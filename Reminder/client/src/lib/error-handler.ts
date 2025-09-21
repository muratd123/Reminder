/**
 * Global error handling utilities for production-ready error management
 */

export interface ErrorInfo {
  timestamp: Date;
  message: string;
  stack?: string;
  context?: Record<string, any>;
  level: 'error' | 'warning' | 'info';
}

class ErrorHandler {
  private errors: ErrorInfo[] = [];
  private maxErrors = 100; // Keep only last 100 errors

  constructor() {
    this.setupGlobalHandlers();
  }

  private setupGlobalHandlers() {
    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      const error = event.reason;
      this.logError('Unhandled Promise Rejection', error, {
        type: 'unhandledrejection',
        handled: false
      });
      
      // Prevent default console error
      event.preventDefault();
    });

    // Handle global errors
    window.addEventListener('error', (event) => {
      this.logError('Global Error', event.error || event.message, {
        type: 'global_error',
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      });
    });

    // Handle React error boundary fallback
    window.addEventListener('react-error', (event: Event) => {
      const customEvent = event as CustomEvent;
      this.logError('React Component Error', customEvent.detail?.error, {
        type: 'react_error',
        componentStack: customEvent.detail?.componentStack
      });
    });
  }

  logError(message: string, error?: any, context?: Record<string, any>, level: 'error' | 'warning' | 'info' = 'error') {
    const errorInfo: ErrorInfo = {
      timestamp: new Date(),
      message,
      stack: error?.stack || error?.toString(),
      context,
      level
    };

    this.errors.push(errorInfo);
    
    // Keep only the last maxErrors
    if (this.errors.length > this.maxErrors) {
      this.errors.shift();
    }

    // Log to console in development
    if (import.meta.env.DEV) {
      console.group(`🔥 ${level.toUpperCase()}: ${message}`);
      if (error) console.error(error);
      if (context) console.table(context);
      console.groupEnd();
    }

    // In production, you might want to send to error tracking service
    // this.sendToErrorTrackingService(errorInfo);
  }

  getRecentErrors(count = 10): ErrorInfo[] {
    return this.errors.slice(-count);
  }

  clearErrors() {
    this.errors = [];
  }

  // Utility for wrapping async functions with error handling
  async safeAsync<T>(
    fn: () => Promise<T>,
    fallback?: T,
    errorContext?: Record<string, any>
  ): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      this.logError('Async Function Error', error, {
        ...errorContext,
        function: fn.name || 'anonymous'
      });
      
      if (fallback !== undefined) {
        return fallback;
      }
      throw error;
    }
  }

  // Utility for wrapping sync functions with error handling
  safe<T>(
    fn: () => T,
    fallback?: T,
    errorContext?: Record<string, any>
  ): T {
    try {
      return fn();
    } catch (error) {
      this.logError('Sync Function Error', error, {
        ...errorContext,
        function: fn.name || 'anonymous'
      });
      
      if (fallback !== undefined) {
        return fallback;
      }
      throw error;
    }
  }
}

export const errorHandler = new ErrorHandler();

// Helper function for React components
export function withErrorHandling<T extends (...args: any[]) => any>(
  fn: T,
  context?: Record<string, any>
): T {
  return ((...args: any[]) => {
    try {
      const result = fn(...args);
      
      // Handle async functions
      if (result && typeof result.then === 'function') {
        return result.catch((error: any) => {
          errorHandler.logError('React Handler Error', error, context);
          throw error;
        });
      }
      
      return result;
    } catch (error) {
      errorHandler.logError('React Handler Error', error, context);
      throw error;
    }
  }) as T;
}