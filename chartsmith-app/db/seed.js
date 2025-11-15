/**
 * Database seed script
 * Populates database with sample data for development
 *
 * Usage:
 *   node db/seed.js
 */

const { Pool } = require("pg");
const path = require("path");

// Load environment variables from .env.local
require("dotenv").config({ path: path.join(__dirname, "../.env.local") });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

/**
 * Clear all data from tables (for clean seeding)
 */
async function clearData() {
  console.log("Clearing existing data...");

  await pool.query("TRUNCATE users, workspaces, workspace_files, workspace_chat CASCADE");

  console.log("✓ Data cleared");
}

/**
 * Seed users
 */
async function seedUsers() {
  console.log("\nSeeding users...");

  const users = [
    {
      email: "sarah@example.com",
      name: "Sarah Chen",
      provider: "google",
      provider_id: "google_123456",
    },
    {
      email: "marcus@example.com",
      name: "Marcus Rodriguez",
      provider: "github",
      provider_id: "github_789012",
    },
  ];

  for (const user of users) {
    await pool.query(
      `INSERT INTO users (email, name, provider, provider_id)
       VALUES ($1, $2, $3, $4)`,
      [user.email, user.name, user.provider, user.provider_id]
    );
    console.log(`  ✓ Created user: ${user.email}`);
  }
}

/**
 * Seed workspaces
 */
async function seedWorkspaces() {
  console.log("\nSeeding workspaces...");

  // Get Sarah's user_id
  const sarahResult = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    ["sarah@example.com"]
  );
  const sarahId = sarahResult.rows[0].id;

  // Get Marcus's user_id
  const marcusResult = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    ["marcus@example.com"]
  );
  const marcusId = marcusResult.rows[0].id;

  const workspaces = [
    {
      user_id: sarahId,
      name: "my-nodejs-api",
      description: "Helm chart for Node.js REST API",
    },
    {
      user_id: sarahId,
      name: "postgres-db",
      description: "PostgreSQL database deployment",
    },
    {
      user_id: marcusId,
      name: "nginx-ingress",
      description: "NGINX ingress controller",
    },
  ];

  for (const workspace of workspaces) {
    await pool.query(
      `INSERT INTO workspaces (user_id, name, description)
       VALUES ($1, $2, $3)`,
      [workspace.user_id, workspace.name, workspace.description]
    );
    console.log(`  ✓ Created workspace: ${workspace.name}`);
  }
}

/**
 * Seed workspace files
 */
async function seedWorkspaceFiles() {
  console.log("\nSeeding workspace files...");

  // Get my-nodejs-api workspace_id
  const workspaceResult = await pool.query(
    "SELECT id FROM workspaces WHERE name = $1",
    ["my-nodejs-api"]
  );
  const workspaceId = workspaceResult.rows[0].id;

  const files = [
    {
      workspace_id: workspaceId,
      file_path: "Chart.yaml",
      content: `apiVersion: v2
name: my-nodejs-api
description: A Helm chart for Node.js API
type: application
version: 0.1.0
appVersion: "1.0"`,
      revision_number: 1,
    },
    {
      workspace_id: workspaceId,
      file_path: "values.yaml",
      content: `replicaCount: 2

image:
  repository: my-nodejs-api
  pullPolicy: IfNotPresent
  tag: "1.0"

service:
  type: ClusterIP
  port: 3000

ingress:
  enabled: false`,
      revision_number: 1,
    },
    {
      workspace_id: workspaceId,
      file_path: "templates/deployment.yaml",
      content: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "my-nodejs-api.fullname" . }}
  labels:
    {{- include "my-nodejs-api.labels" . | nindent 4 }}
spec:
  replicas: {{ .Values.replicaCount }}
  selector:
    matchLabels:
      {{- include "my-nodejs-api.selectorLabels" . | nindent 6 }}
  template:
    metadata:
      labels:
        {{- include "my-nodejs-api.selectorLabels" . | nindent 8 }}
    spec:
      containers:
      - name: {{ .Chart.Name }}
        image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
        imagePullPolicy: {{ .Values.image.pullPolicy }}
        ports:
        - name: http
          containerPort: 3000
          protocol: TCP`,
      revision_number: 1,
    },
  ];

  for (const file of files) {
    await pool.query(
      `INSERT INTO workspace_files (workspace_id, file_path, content, revision_number)
       VALUES ($1, $2, $3, $4)`,
      [file.workspace_id, file.file_path, file.content, file.revision_number]
    );
    console.log(`  ✓ Created file: ${file.file_path}`);
  }
}

/**
 * Seed workspace chat
 */
async function seedWorkspaceChat() {
  console.log("\nSeeding workspace chat...");

  // Get my-nodejs-api workspace_id
  const workspaceResult = await pool.query(
    "SELECT id FROM workspaces WHERE name = $1",
    ["my-nodejs-api"]
  );
  const workspaceId = workspaceResult.rows[0].id;

  const messages = [
    {
      workspace_id: workspaceId,
      role: "user",
      content: "Create a Helm chart for my Node.js API that runs on port 3000",
    },
    {
      workspace_id: workspaceId,
      role: "assistant",
      content: "I'll create a Helm chart for your Node.js API. Let me generate the basic structure with Chart.yaml, values.yaml, and deployment template.",
    },
    {
      workspace_id: workspaceId,
      role: "user",
      content: "Add health checks to the deployment",
    },
    {
      workspace_id: workspaceId,
      role: "assistant",
      content: "I'll add liveness and readiness probes to your deployment. These will help Kubernetes ensure your application is healthy and ready to receive traffic.",
    },
  ];

  for (const message of messages) {
    await pool.query(
      `INSERT INTO workspace_chat (workspace_id, role, content)
       VALUES ($1, $2, $3)`,
      [message.workspace_id, message.role, message.content]
    );
    console.log(`  ✓ Created message: ${message.role}`);
  }
}

/**
 * Main execution
 */
async function main() {
  console.log("Starting database seed...\n");

  try {
    await clearData();
    await seedUsers();
    await seedWorkspaces();
    await seedWorkspaceFiles();
    await seedWorkspaceChat();

    console.log("\n✓ Database seeded successfully!");
    console.log("\nSample data created:");
    console.log("  - 2 users (sarah@example.com, marcus@example.com)");
    console.log("  - 3 workspaces");
    console.log("  - 3 files in my-nodejs-api workspace");
    console.log("  - 4 chat messages in my-nodejs-api workspace");
  } catch (error) {
    console.error("\n✗ Seed error:", error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
