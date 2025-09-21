// Farcaster Mini App SDK integration
import { sdk } from '@farcaster/miniapp-sdk';

export interface FarcasterUser {
  fid: string;
  username: string;
  displayName: string;
  pfpUrl?: string;
}

export interface FarcasterSDK {
  init(): Promise<void>;
  isReady(): boolean;
  getCurrentUser(): Promise<FarcasterUser | null>;
  openUrl(url: string): void;
  shareText(text: string): Promise<void>;
  close(): void;
  signIn(): Promise<{ message: string; signature: string } | null>;
  getEthereumProvider(): Promise<any>;
}

class FarcasterSDKImpl implements FarcasterSDK {
  private initialized = false;

  async init(): Promise<void> {
    try {
      // Initialize the official Farcaster SDK
      await sdk.actions.ready();
      this.initialized = true;
      console.log("Farcaster SDK initialized successfully");
    } catch (error) {
      console.error("Failed to initialize Farcaster SDK:", error);
      // Do NOT set initialized to true on failure
      this.initialized = false;
      console.log("Farcaster SDK initialization failed - running in fallback mode");
    }
  }

  isReady(): boolean {
    return this.initialized;
  }

  async getCurrentUser(): Promise<FarcasterUser | null> {
    try {
      // Only try to get Farcaster context if SDK initialized properly
      if (this.initialized) {
        const context = await sdk.context;
        if (context?.user) {
          return {
            fid: String(context.user.fid),
            username: context.user.username || `user${context.user.fid}`,
            displayName: context.user.displayName || context.user.username || `User ${context.user.fid}`,
            pfpUrl: context.user.pfpUrl
          };
        }
      }
    } catch (error) {
      console.warn("Failed to get Farcaster user context:", error);
    }

    // Return null if not in Farcaster environment or no user context
    return null;
  }

  async signIn(): Promise<{ message: string; signature: string } | null> {
    if (!this.initialized) {
      throw new Error("Farcaster SDK not initialized");
    }

    try {
      // Check if we're in a Farcaster environment with a real user
      const context = await sdk.context;
      if (context?.user) {
        // In a real implementation, this would use proper Farcaster auth flow
        // For now, we indicate the user is authenticated via context
        const nonce = crypto.randomUUID();
        return {
          message: `RemindCrypto authentication nonce: ${nonce}`,
          signature: `fc_context_auth_${context.user.fid}_${Date.now()}`
        };
      }
      
      // No user context available
      console.warn("No Farcaster user context available for authentication");
      return null;
    } catch (error) {
      console.error("Failed to sign in:", error);
      return null;
    }
  }

  async getEthereumProvider(): Promise<any> {
    if (!this.initialized) {
      throw new Error("Farcaster SDK not initialized");
    }

    try {
      // Check if we're in Farcaster with user context
      const context = await sdk.context;
      if (context?.user) {
        // In Farcaster Mini Apps, wallet functionality is typically handled
        // through the host client, not direct provider access
        console.warn("Ethereum provider access in Farcaster Mini Apps should be handled through the host client");
        return null;
      }
      
      // Not in Farcaster environment
      return null;
    } catch (error) {
      console.error("Failed to get Ethereum provider:", error);
      return null;
    }
  }

  openUrl(url: string): void {
    if (!this.initialized) {
      console.warn("Farcaster SDK not initialized");
      return;
    }

    try {
      sdk.actions.openUrl(url);
    } catch (error) {
      console.warn("Failed to open URL via Farcaster, falling back to window.open:", error);
      window.open(url, '_blank');
    }
  }

  async shareText(text: string): Promise<void> {
    try {
      // Check if in Farcaster environment by checking for user context
      if (this.initialized) {
        const context = await sdk.context;
        if (context?.user) {
          // In Farcaster environment - use compose flow
          const composeUrl = `https://warpcast.com/~/compose?text=${encodeURIComponent(text)}`;
          await sdk.actions.openUrl(composeUrl);
          return;
        }
      }
    } catch (error) {
      console.warn("Failed to share via Farcaster, falling back to native share:", error);
    }

    // Fallback to native sharing for non-Farcaster environments
    try {
      if (navigator.share) {
        await navigator.share({ text });
      } else {
        await navigator.clipboard.writeText(text);
      }
    } catch (error) {
      console.warn("Failed to share text:", error);
    }
  }

  close(): void {
    if (!this.initialized) {
      console.warn("Farcaster SDK not initialized");
      return;
    }

    try {
      sdk.actions.close();
    } catch (error) {
      console.warn("Failed to close via Farcaster SDK:", error);
    }
  }
}

export const farcasterSDK = new FarcasterSDKImpl();

// Hook for React components
export function useFarcaster() {
  return {
    sdk: farcasterSDK,
    isReady: farcasterSDK.isReady(),
  };
}

// Additional utility functions for Farcaster integration
export async function isFarcasterMiniApp(): Promise<boolean> {
  try {
    const context = await sdk.context;
    return Boolean(context?.user);
  } catch {
    return false;
  }
}

export async function getFarcasterContext() {
  try {
    return await sdk.context;
  } catch {
    return null;
  }
}
