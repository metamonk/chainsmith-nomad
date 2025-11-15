# Database Backup Strategy

## Overview

This document outlines the backup and recovery strategy for Chartsmith's PostgreSQL database across different environments.

## Backup Objectives

- **RTO (Recovery Time Objective):** < 1 hour
- **RPO (Recovery Point Objective):** < 15 minutes
- **Retention:** 30 days for production, 7 days for staging

## Production Backups

### Automated Backups

#### Vercel Postgres (Recommended)

If using Vercel Postgres:
- **Automatic backups:** Daily at 2:00 AM UTC
- **Retention:** 30 days
- **Point-in-time recovery:** Available for Pro plan
- **Location:** Managed by Vercel in same region as database

Access backups via Vercel Dashboard:
```
https://vercel.com/[team]/[project]/stores/postgres/[database]/backups
```

#### Self-Hosted PostgreSQL

If self-hosting, use `pg_dump` with cron:

```bash
# /etc/cron.d/chartsmith-backup
0 2 * * * postgres /usr/local/bin/chartsmith-backup.sh
```

**Backup Script** (`/usr/local/bin/chartsmith-backup.sh`):

```bash
#!/bin/bash
set -e

# Configuration
DB_NAME="chartsmith"
DB_USER="chartsmith_user"
BACKUP_DIR="/var/backups/chartsmith"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/chartsmith_$TIMESTAMP.sql.gz"
RETENTION_DAYS=30

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Create backup
pg_dump -U "$DB_USER" -d "$DB_NAME" -F c -b -v | gzip > "$BACKUP_FILE"

# Verify backup
if [ -f "$BACKUP_FILE" ]; then
  echo "Backup created successfully: $BACKUP_FILE"
  SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
  echo "Backup size: $SIZE"
else
  echo "Backup failed!" >&2
  exit 1
fi

# Upload to S3 (optional but recommended)
if command -v aws &> /dev/null; then
  aws s3 cp "$BACKUP_FILE" "s3://chartsmith-backups/production/"
  echo "Backup uploaded to S3"
fi

# Delete old backups
find "$BACKUP_DIR" -name "chartsmith_*.sql.gz" -mtime +$RETENTION_DAYS -delete
echo "Old backups cleaned up (retention: $RETENTION_DAYS days)"

# Log completion
echo "$(date): Backup completed successfully" >> /var/log/chartsmith-backup.log
```

Make executable:
```bash
chmod +x /usr/local/bin/chartsmith-backup.sh
```

### Continuous Archiving (WAL)

For production environments requiring minimal data loss, enable WAL archiving:

**PostgreSQL Configuration** (`postgresql.conf`):

```
wal_level = replica
archive_mode = on
archive_command = 'test ! -f /var/lib/postgresql/wal_archive/%f && cp %p /var/lib/postgresql/wal_archive/%f'
```

**Archive to S3:**

```bash
archive_command = 'aws s3 cp %p s3://chartsmith-backups/wal/%f'
```

## Development Backups

### Local Development

Manual backups for local development:

```bash
# Backup
pg_dump -h localhost -U chartsmith_user -d chartsmith -F c -f chartsmith_dev_backup.dump

# Restore
pg_restore -h localhost -U chartsmith_user -d chartsmith -c chartsmith_dev_backup.dump
```

### Docker Development

Backup Docker database volume:

```bash
# Backup
docker-compose exec db pg_dump -U chartsmith_user chartsmith | gzip > chartsmith_dev_backup.sql.gz

# Restore
gunzip < chartsmith_dev_backup.sql.gz | docker-compose exec -T db psql -U chartsmith_user chartsmith
```

## Staging Backups

Similar to production but with reduced retention:

```bash
# Cron: Daily at 3:00 AM
0 3 * * * postgres /usr/local/bin/chartsmith-backup.sh

# Retention: 7 days
RETENTION_DAYS=7
```

## Recovery Procedures

### Full Database Restore

#### Vercel Postgres

1. Go to Vercel Dashboard → Database → Backups
2. Select backup to restore
3. Click "Restore"
4. Confirm restoration

#### Self-Hosted

```bash
# 1. Stop application
docker-compose stop app

# 2. Drop and recreate database
psql -U postgres -c "DROP DATABASE chartsmith;"
psql -U postgres -c "CREATE DATABASE chartsmith OWNER chartsmith_user;"

# 3. Restore from backup
gunzip -c chartsmith_20241115_020000.sql.gz | pg_restore -U chartsmith_user -d chartsmith -v

# 4. Restart application
docker-compose start app
```

### Point-in-Time Recovery (PITR)

If WAL archiving is enabled:

```bash
# 1. Restore base backup
pg_restore -U chartsmith_user -d chartsmith -c base_backup.dump

# 2. Configure recovery.conf
cat > /var/lib/postgresql/data/recovery.conf <<EOF
restore_command = 'cp /var/lib/postgresql/wal_archive/%f %p'
recovery_target_time = '2024-11-15 14:30:00'
EOF

# 3. Restart PostgreSQL
systemctl restart postgresql

# 4. Verify recovery
psql -U chartsmith_user -d chartsmith -c "SELECT NOW();"
```

### Partial Data Recovery

Recover specific tables:

```bash
# Restore only users table
pg_restore -U chartsmith_user -d chartsmith -t users chartsmith_backup.dump

# Restore specific workspace
pg_restore -U chartsmith_user -d chartsmith -t workspaces -t workspace_files \
  --data-only chartsmith_backup.dump
```

## Testing Backups

### Monthly Backup Validation

Test backups monthly to ensure they're valid:

```bash
#!/bin/bash
# /usr/local/bin/chartsmith-backup-test.sh

# Create test database
psql -U postgres -c "CREATE DATABASE chartsmith_backup_test;"

# Restore latest backup
LATEST_BACKUP=$(ls -t /var/backups/chartsmith/*.sql.gz | head -1)
gunzip -c "$LATEST_BACKUP" | pg_restore -U postgres -d chartsmith_backup_test -v

# Run basic queries to verify data
psql -U postgres -d chartsmith_backup_test -c "SELECT COUNT(*) FROM users;"
psql -U postgres -d chartsmith_backup_test -c "SELECT COUNT(*) FROM workspaces;"

# Drop test database
psql -U postgres -c "DROP DATABASE chartsmith_backup_test;"

echo "Backup validation completed successfully"
```

### Automated Testing

Add to CI/CD pipeline:

```yaml
# .github/workflows/backup-test.yml
name: Backup Test

on:
  schedule:
    - cron: '0 4 1 * *' # Monthly on 1st at 4 AM

jobs:
  test-backup:
    runs-on: ubuntu-latest
    steps:
      - name: Download latest backup from S3
        run: aws s3 cp s3://chartsmith-backups/production/latest.sql.gz backup.sql.gz

      - name: Setup PostgreSQL
        run: |
          sudo systemctl start postgresql
          sudo -u postgres createdb chartsmith_test

      - name: Restore backup
        run: gunzip -c backup.sql.gz | sudo -u postgres pg_restore -d chartsmith_test -v

      - name: Verify data
        run: |
          sudo -u postgres psql -d chartsmith_test -c "SELECT COUNT(*) FROM users;"
          sudo -u postgres psql -d chartsmith_test -c "SELECT COUNT(*) FROM workspaces;"
```

## Monitoring

### Backup Success Monitoring

**CloudWatch Alarms** (if using AWS):

```bash
# Create SNS topic for alerts
aws sns create-topic --name chartsmith-backup-alerts

# Create CloudWatch alarm
aws cloudwatch put-metric-alarm \
  --alarm-name chartsmith-backup-failure \
  --alarm-description "Alert when backup fails" \
  --metric-name BackupSuccess \
  --namespace Chartsmith \
  --statistic Sum \
  --period 86400 \
  --threshold 0 \
  --comparison-operator LessThanThreshold \
  --alarm-actions arn:aws:sns:us-east-1:123456789:chartsmith-backup-alerts
```

**Log Monitoring:**

```bash
# Check backup logs
tail -f /var/log/chartsmith-backup.log

# Alert on failures
grep "failed" /var/log/chartsmith-backup.log && \
  mail -s "Backup Failed" admin@chartsmith.com < /var/log/chartsmith-backup.log
```

## Backup Storage

### Storage Locations

1. **Primary:** Local disk (`/var/backups/chartsmith`)
2. **Secondary:** S3 bucket (`s3://chartsmith-backups/production/`)
3. **Tertiary:** Glacier (for long-term retention)

### S3 Lifecycle Policy

```json
{
  "Rules": [
    {
      "Id": "TransitionToGlacier",
      "Status": "Enabled",
      "Prefix": "production/",
      "Transitions": [
        {
          "Days": 30,
          "StorageClass": "GLACIER"
        }
      ],
      "Expiration": {
        "Days": 365
      }
    }
  ]
}
```

## Security

### Backup Encryption

Encrypt backups at rest:

```bash
# Encrypt backup with GPG
pg_dump -U chartsmith_user chartsmith | \
  gzip | \
  gpg --encrypt --recipient backup@chartsmith.com > \
  chartsmith_backup_encrypted.sql.gz.gpg

# Decrypt and restore
gpg --decrypt chartsmith_backup_encrypted.sql.gz.gpg | \
  gunzip | \
  psql -U chartsmith_user chartsmith
```

### Access Control

Restrict backup file permissions:

```bash
chmod 600 /var/backups/chartsmith/*.sql.gz
chown postgres:postgres /var/backups/chartsmith/*.sql.gz
```

S3 bucket policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:*",
      "Resource": "arn:aws:s3:::chartsmith-backups/*",
      "Condition": {
        "Bool": {
          "aws:SecureTransport": "false"
        }
      }
    }
  ]
}
```

## Disaster Recovery Checklist

- [ ] Identify backup to restore from
- [ ] Notify team of recovery operation
- [ ] Stop application to prevent data conflicts
- [ ] Verify backup integrity
- [ ] Create snapshot of current state (if possible)
- [ ] Execute restore procedure
- [ ] Run database migrations if needed
- [ ] Verify data integrity
- [ ] Test critical application functions
- [ ] Restart application
- [ ] Monitor for errors
- [ ] Document incident and lessons learned

## Contact Information

**Backup Administrator:** ops@chartsmith.com
**On-Call Engineer:** oncall@chartsmith.com
**Escalation:** cto@chartsmith.com

## References

- PostgreSQL Backup Documentation: https://www.postgresql.org/docs/current/backup.html
- Vercel Postgres Backups: https://vercel.com/docs/storage/vercel-postgres/backups
- AWS RDS Backups: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_CommonTasks.BackupRestore.html
