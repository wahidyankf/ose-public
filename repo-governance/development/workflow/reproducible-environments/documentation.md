---
description: README setup-instruction template, troubleshooting entries, and common development-task documentation examples.
when_to_use: Use when writing or reviewing a README's setup/troubleshooting sections, or a project's common-tasks documentation.
---

# Documentation

## README Setup Instructions

**Clear, step-by-step setup**:

````markdown
## Environment Setup

### Prerequisites

- [mise](https://mise.jdx.dev/) - pinned JavaScript toolchain
- [Podman](https://podman.io/) - Rootless container engine for local services (PostgreSQL, Redis), used with `podman compose`
- Git - Version control

### Installation

1. **Install the pinned mise release**:

   ```bash
   # Follow the repository tool inventory and Phase 3.
   ```
````

1. **Clone Repository**:

   ```bash
   git clone https://github.com/wahidyankf/ose-public.git
   cd open-sharia-enterprise
   ```

2. **Install Dependencies**:

   ```bash
   mise trust
   mise install
   pnpm install --frozen-lockfile
   ```

   The pinned runtime and package manager come from .mise.toml and package.json.

3. **Configure Environment**:

   ```bash
   cp .env.example .env
   # Edit .env with your values
   ```

4. **Start Services**:

   ```bash
   export PODMAN_COMPOSE_PROVIDER="$(command -v podman-compose)"
   podman compose up -d
   ```

5. **Run Development Server**:

   ```bash
   pnpm run dev
   ```

6. **Verify Setup**:
   - Application: <http://localhost:3000>
   - API health: <http://localhost:3000/health>

## Troubleshooting

**Issue**: "node: command not found"

- **Solution**: Install and activate the pinned mise toolchain

**Issue**: "Cannot connect to database"

- **Solution**: Ensure the rootless Podman engine is running (on macOS, the Podman machine) and services started with `podman compose up`

**Issue**: "Port 3000 already in use"

- **Solution**: Change API_PORT in .env file

````

### Development Workflow Documentation

**Document common tasks**:

```markdown
## Common Development Tasks

### Running Tests

```bash
pnpm test                    # All tests
pnpm run test:unit          # Unit tests only
pnpm run test:integration   # Integration tests only
````

## Database Migrations

```bash
pnpm run db:migrate         # Run migrations
pnpm run db:rollback        # Rollback last migration
pnpm run db:seed            # Seed test data
```

## Code Quality

```bash
pnpm run lint               # Check code style
pnpm run format             # Auto-format with oxfmt
pnpm run type-check         # TypeScript type checking
```

````

## Automated Setup Scripts

### setup.sh

**Automate repetitive setup steps**:

```bash
#!/bin/bash
set -e

echo "Setting up Open Sharia Enterprise development environment..."

# Require the installed and trusted pinned toolchain
mise install

# Install dependencies
echo " Installing dependencies..."
pnpm install --frozen-lockfile

echo " Dependencies installed"

# Setup environment
if [ ! -f .env ]; then
    echo "️  Creating .env file..."
    cp .env.example .env
    echo " .env created (please update with your values)"
else
    echo " .env already exists"
fi

# Start Podman services
echo " Starting Podman services..."
export PODMAN_COMPOSE_PROVIDER="$(command -v podman-compose)"
podman compose up -d

echo " Services started"

# Wait for database
echo " Waiting for database..."
sleep 5

# Run migrations
echo "️  Running database migrations..."
pnpm run db:migrate

echo " Migrations complete"

echo ""
echo "PASS: Setup complete!"
echo ""
echo "To start development server:"
echo "  pnpm run dev"
echo ""
echo "Application will be available at:"
echo "  http://localhost:3000"
````

**Usage**:

```bash
./scripts/setup.sh
```
