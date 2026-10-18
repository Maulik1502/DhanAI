import type { NextAuthConfig } from 'next-auth';
import Google from 'next-auth/providers/google';
import Credentials from 'next-auth/providers/credentials';

export const authConfig = {
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? 'dhanai-demo-secret-key-2026',
  trustHost: true,
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID || 'demo-client-id',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || 'demo-client-secret',
    }),
    Credentials({
      name: 'Demo Login',
      credentials: {
        email: { label: 'Email', type: 'text' },
        onboarded: { label: 'Onboarded', type: 'text' },
      },
      async authorize(credentials) {
        const email = ((credentials?.email as string) || 'demo@dhanai.com').toLowerCase().trim();
        const isAdmin = email === 'admin@dhanai.com' || (process.env.ADMIN_EMAILS && process.env.ADMIN_EMAILS.toLowerCase().includes(email));
        const isOnboarded = credentials?.onboarded === 'false' ? false : true;
        return {
          id: isAdmin ? 'admin-user-id' : 'demo-user-id',
          name: isAdmin ? 'System Administrator' : 'Demo Investor',
          email,
          image: null,
          onboarded: isOnboarded,
          plan: isAdmin ? 'ELITE' : 'PRO',
        };
      },
    }),
  ],
  session: { strategy: 'jwt' },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.plan = (user as any).plan || 'PRO';
        token.onboarded = (user as any).onboarded !== undefined ? (user as any).onboarded : true;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        (session.user as any).plan = token.plan;
        (session.user as any).onboarded = token.onboarded;
      }
      return session;
    },
  },
  pages: { signIn: '/login', error: '/login' },
} satisfies NextAuthConfig;

