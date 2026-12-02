<div align="center">

# VALUE VISUALS

### Financial Market Intelligence & Portfolio Visualization

*Noise -> Signal -> Value*

[![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)

[![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![Cloudflare](https://img.shields.io/badge/Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://www.cloudflare.com/)

[![Build Status](https://img.shields.io/badge/GitHub_Actions-CI%2FCD-2088FF?logo=githubactions&logoColor=white)](https://github.com/value-visuals/app.valuevisuals.io/actions)
[![Release](https://img.shields.io/github/v/release/value-visuals/app.valuevisuals.io?color=blue)](https://github.com/value-visuals/app.valuevisuals.io/releases)
[![Last Commit](https://img.shields.io/github/last-commit/value-visuals/app.valuevisuals.io)](https://github.com/value-visuals/app.valuevisuals.io/commits/main/)
[![Security](https://img.shields.io/badge/Security-Responsible_Disclosure-2ea44f?logo=shield)](https://valuevisuals.io/.well-known/security.txt)

---

**[Website](https://valuevisuals.io)** ·
**[Launch Application](https://app.valuevisuals.io)** ·
**[API Repository](https://github.com/value-visuals/api.valuevisuals.io)** ·
**[X](https://x.com/value_visuals)**

</div>

---

## Overview

Value Visuals is a real-time financial market intelligence
and portfolio visualization platform for cryptocurrencies,
precious metals, commodities, currencies and global assets.

Built with Next.js and TypeScript, Value Visuals delivers
a unified, data-driven experience for understanding asset
valuations, historical market performance and personal
portfolio holdings.

The platform is supported by an independently developed API,
dedicated market data processing infrastructure and
security-focused production architecture.

Built with Next.js and TypeScript, the application delivers a
responsive, data-driven experience supported by an independent
back-end API and market data processing infrastructure.

## Navigation

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Local Development](#local-development)
- [Docker](#docker)
- [CI/CD](#cicd)
- [Security](#security)
- [Related Repositories](#related-repositories)

## Features

### Market Intelligence

- Real-time cryptocurrency and precious metals valuations.
- Interactive historical price charts.
- Multi-currency support for USD, EUR and GBP.
- Asset market capitalization and performance metrics.
- Top 100 global assets ranked by market capitalization.
- Prediction market data and analysis.
- Individual asset dashboards and market overviews.

### Portfolio Management

- Personal asset holdings and portfolio visualization.
- Cryptocurrency and precious metals tracking.
- Portfolio allocation and valuation.
- Precious metals unit conversion.
- Secure, authenticated account management.

### Application Experience

- Responsive desktop and mobile interfaces.
- Interactive financial data visualization.
- Light and dark theme support.
- Reusable application components.
- Optimized market data retrieval and rendering.

## Technology Stack

| Component | Technology |
|-----------|------------|
| Framework | Next.js |
| Language | TypeScript |
| UI | React |
| Routing | Next.js App Router |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore via the back-end API |
| Back-end | Node.js, Express |
| Containerization | Docker |
| CI/CD | GitHub Actions |
| Container Registry | Docker Hub |
| Reverse Proxy | NGINX |
| Edge Security | Cloudflare |

## Architecture

Value Visuals maintains independently developed services for
application delivery, API processing and market data ingestion.

```text
Value Visuals Application
          |
    Value Visuals API
          |
    Cloud Firestore
          |
   Market Data Engine
```

- **Application:** User interface, authentication flows,
  market visualization and portfolio management.
- **API:** Application services, market data retrieval,
  authentication and protected data operations.
- **Market Data Engine:** Market data collection, processing
  and persistence.

This separation allows each service to be developed, maintained
and scaled independently.

### Service Endpoints

| Service | URL |
|---------|-----|
| Website | https://valuevisuals.io |
| Application | https://app.valuevisuals.io |
| Production API | https://api.valuevisuals.io |

## Project Structure

```text
app.valuevisuals.io/
├── .github/
│   └── workflows/     # CI/CD workflows
├── public/            # Static application assets
├── src/
│   ├── app/           # App Router pages and API routes
│   ├── components/    # Reusable application components
│   └── lib/           # Shared utilities and service integrations
├── Dockerfile
├── .dockerignore
├── package.json
├── package-lock.json
└── README.md
```

## Local Development

### Prerequisites

- Node.js 22
- npm
- Firebase project configuration
- Access to a compatible Value Visuals API deployment
- Docker (optional)

### Installation

```bash
git clone https://github.com/value-visuals/app.valuevisuals.io.git
cd app.valuevisuals.io
npm ci
```

### Environment Configuration

Create a `.env.local` file in the project root with the
required Firebase client configuration.

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

Variables prefixed with `NEXT_PUBLIC_` are exposed to the
browser and must not contain private credentials.

Private service credentials and administrative secrets must
remain within authorized server-side environments.

### Development Server

```bash
npm run dev
```

### Production Build

```bash
npm run build
npm start
```

### Dependency Security Audit

```bash
npm audit --omit=dev
```

Dependency updates should be reviewed for relevance,
compatibility and security impact before deployment.

## Docker

The application uses a multi-stage Docker build with an
Alpine-based Node.js runtime.

Firebase client configuration is provided through build
arguments during the Next.js production build.

The production container runs as a non-root user with
development dependencies excluded from the runtime environment.

### Deployment

Production images are published through GitHub Actions
to Docker Hub.

Application containers are deployed behind an NGINX reverse
proxy, with published application ports restricted to the
local host interface.

External application traffic is delivered through the
configured HTTPS domain rather than directly through
published container ports.

## CI/CD

GitHub Actions automates application builds and container
image publishing.

The deployment workflow includes:

- Environment-scoped registry credentials.
- Least-privilege GitHub workflow permissions.
- Restricted deployment branches.
- Required registry configuration validation.
- Docker BuildKit caching.
- Branch-based and commit-based image tagging.
- AMD64 production image builds.

### Release Management

| Branch | Purpose |
|--------|---------|
| `test` | Development and integration testing |
| `qa` | Quality assurance and release validation |
| `main` | Production releases |

Changes are promoted through the following release process:

```text
test → qa → main
```

Production releases are deployed following functional
validation and quality assurance.

## Security

Value Visuals implements layered security controls across
application services and production infrastructure.

These controls include:

- HTTPS-encrypted application communication.
- Firebase-based user authentication.
- Protected account and portfolio operations.
- Controlled cross-origin API access.
- Authenticated API origin protection.
- Cloudflare web application firewall protection.
- Non-root container execution.
- Restricted container network exposure.
- Environment-based credential management.
- Hardened CI/CD workflow permissions.
- Dependency vulnerability monitoring.

Security improvements are implemented incrementally to
preserve application reliability and minimize disruption.

### Responsible Disclosure

Security vulnerabilities should be reported privately through
the designated security reporting channel.

Please refer to:

https://valuevisuals.io/.well-known/security.txt

Do not disclose sensitive security findings through public
GitHub issues.

## Related Repositories

| Repository | Description |
|------------|-------------|
| [app.valuevisuals.io](https://github.com/value-visuals/app.valuevisuals.io) | Web application and visualization layer |
| [api.valuevisuals.io](https://github.com/value-visuals/api.valuevisuals.io) | Back-end API and application services |
| [market-data-engine](https://github.com/value-visuals/market-data-engine) | Market data collection and processing |

## Resources

- [Website](https://valuevisuals.io)
- [Application](https://app.valuevisuals.io)
- [GitHub](https://github.com/value-visuals)
- [X](https://x.com/value_visuals)

---

**Value Visuals — Financial Market Intelligence and Portfolio Visualization.**
