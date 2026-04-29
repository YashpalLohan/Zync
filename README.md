# Zync

**Zync** is a high-performance, modern version control platform designed for speed, collaboration, and high-density information management. It provides a seamless experience for managing repositories, commits, branches, and pull requests with a focus on visual clarity and developer productivity.

## Features

- **Blazing Fast Navigation**: Instant tab switching and repository explorer.
- **Advanced Code Intelligence**: Built-in diff viewer and syntax highlighting.
- **Robust Multi-Branching**: Create, manage, and merge branches with ease.
- **Streamlined PR Workflow**: Professional pull request management with real-time status updates and timezone-aware timelines.
- **Premium UI**: Clean, high-contrast design system built for professional developers.

## Architecture

Zync is built as a distributed monorepo:

- **Frontend**: React 18, Vite, Lucide Icons, and Tailwind-inspired Vanilla CSS.
- **Backend**: Node.js (Express), PostgreSQL (NeonDB), and Zod for schema validation.
- **Database**: Relational DAG structure for commit history and branch pointers.

## Getting Started

### Prerequisites

- Node.js (v18+)
- PostgreSQL (or NeonDB account)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yashpallohan/zync.git
   cd zync
   ```

2. **Setup Backend**
   ```bash
   cd backend
   npm install
   # Create .env from .env.example and add your DATABASE_URL
   npm run dev
   ```

3. **Setup Frontend**
   ```bash
   cd ../frontend
   npm install
   npm run dev
   ```

## Tech Stack

- **Frontend**: [React](https://reactjs.org/), [Vite](https://vitejs.dev/), [Lucide](https://lucide.dev/)
- **Backend**: [Express](https://expressjs.com/), [PostgreSQL](https://www.postgresql.org/)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Formatting**: [Date-fns](https://date-fns.org/), [PrismJS](https://prismjs.com/)