import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Email dan Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Kata sandi", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        try {
          const response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email: credentials.email.trim().toLowerCase(),
              password: credentials.password,
            }),
            cache: "no-store",
          });

          const data = await response.json();

          if (!response.ok) {
            console.error("Login backend gagal:", response.status, data.message);
            throw new Error(data.message || "Email atau password salah.");
          }

          const userObj = data.user || data.data?.user;
          const tokenStr = data.token || data.data?.token;

          if (!userObj || !tokenStr) {
            console.error("Data login dari backend tidak lengkap.");
            return null;
          }

          const rawRole = String(userObj.role || "").trim().toUpperCase();
          const role = rawRole === "EVENT_ORGANIZER" ? "EO" : rawRole;
          const allowedRoles = ["USER", "EO", "ADMIN"];

          if (!allowedRoles.includes(role)) {
            console.error("Role tidak dikenali:", rawRole);
            return null;
          }

          return {
            id: String(userObj.id),
            name: userObj.name,
            email: userObj.email,
            role: role,
            accessToken: tokenStr,
          };
        } catch (error) {
          console.error("Gagal menghubungi backend:", error.message);
          throw new Error(error.message || "Gagal login ke akun.");
        }
      },
    }),
  ],

  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },

  pages: {
    signIn: "/login",
  },

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.accessToken = user.accessToken;
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.accessToken = token.accessToken;
      }
      return session;
    },
  },

  secret: process.env.NEXTAUTH_SECRET || "ticket-tixora-super-secret-key-32chars",
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
