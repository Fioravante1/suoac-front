"use client";

import { useAuthPermissions } from "@/shared/auth";
import { SignOutForm } from "@/features/sign-in";

import styles from "./home-page.module.css";

export function HomePage() {
  const { user } = useAuthPermissions();

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <h1>Bem-vindo, {user?.name ?? "Usuário"}!</h1>
        <SignOutForm>
          <button type="submit" className={styles.logoutButton}>
            Sair
          </button>
        </SignOutForm>
      </main>
    </div>
  );
}
