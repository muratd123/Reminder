# RemindCrypto - Farcaster Mini App

## Overview

RemindCrypto is a crypto event reminder application built as a Farcaster Mini App. It allows users to track and receive notifications for important cryptocurrency events like token mints, launches, airdrops, governance votes, staking events, and presales. The application features a modern React frontend with shadcn/ui components, an Express.js backend API, and PostgreSQL database with Drizzle ORM for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming (light/dark mode support)
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for client-side routing
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API with structured error handling and request logging
- **Development**: Hot reload via Vite integration in development mode

### Data Layer
- **Database**: PostgreSQL with Neon Database serverless hosting
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema**: Structured with users, categories, reminders, and reminder_follows tables
- **Migrations**: Drizzle Kit for database schema management

### Authentication & Integration
- **Farcaster Integration**: Custom SDK implementation for Farcaster Mini App functionality
- **User Management**: Farcaster FID-based authentication with fallback mock data
- **Session Management**: Express sessions with PostgreSQL session store

### Component Architecture
- **Design System**: Consistent component library with variant-based styling
- **Responsive Design**: Mobile-first approach with desktop adaptations
- **Accessibility**: ARIA labels and keyboard navigation support
- **Performance**: Code splitting and lazy loading for optimal bundle size

### Data Models
- **Users**: Farcaster profile integration with timezone and notification preferences
- **Categories**: Predefined crypto event types (mint, launch, airdrop, governance, staking, presale)
- **Reminders**: User-created events with priority levels, recurring patterns, and custom data
- **Social Features**: Reminder following system for community engagement

### State Management Strategy
- **Server State**: TanStack Query for API data caching and synchronization
- **Client State**: React useState and useContext for local component state
- **Theme State**: Custom theme provider with localStorage persistence
- **Form State**: React Hook Form for complex form management with validation

## External Dependencies

### Core Framework Dependencies
- **@neondatabase/serverless**: Neon Database PostgreSQL client for serverless environments
- **drizzle-orm**: Type-safe ORM for database operations
- **drizzle-kit**: Database migration and schema management tool
- **express**: Web application framework for Node.js
- **@tanstack/react-query**: Data fetching and caching library

### UI and Styling
- **@radix-ui/***: Headless UI components for accessibility and functionality
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Utility for creating variant-based component APIs
- **lucide-react**: Icon library for consistent iconography

### Form Management and Validation
- **react-hook-form**: Performant forms with easy validation
- **@hookform/resolvers**: Validation resolvers for React Hook Form
- **zod**: TypeScript-first schema validation library
- **drizzle-zod**: Integration between Drizzle ORM and Zod validation

### Development and Build Tools
- **vite**: Fast build tool and development server
- **typescript**: Static type checking for JavaScript
- **tsx**: TypeScript execution engine for Node.js
- **esbuild**: Fast JavaScript bundler for production builds

### Date and Time Management
- **date-fns**: Modern JavaScript date utility library
- **date-fns-tz**: Timezone support for date-fns

### Farcaster Integration
- Custom Farcaster SDK implementation for Mini App functionality including user authentication, profile data access, and social sharing capabilities

### Session and Security
- **connect-pg-simple**: PostgreSQL session store for Express sessions
- **express**: Web framework with middleware support for security and CORS