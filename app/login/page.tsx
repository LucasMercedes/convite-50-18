"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Login() {
  const router = useRouter();

  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");

  function entrar(e: React.FormEvent) {
    e.preventDefault();

    if (login === "5018" && senha === "5018") {
      localStorage.setItem("admin-logado", "true");
      router.push("/admin");
      return;
    }

    alert("Login ou senha incorretos.");
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "#f5f1e8",
      }}
    >
      <form
        onSubmit={entrar}
        style={{
          width: 350,
          background: "#fff",
          padding: 35,
          borderRadius: 15,
          boxShadow: "0 15px 40px rgba(0,0,0,.1)",
        }}
      >
        <h1 style={{ marginBottom: 25 }}>Área Administrativa</h1>

        <input
          placeholder="Login"
          value={login}
          onChange={(e) => setLogin(e.target.value)}
          style={{
            width: "100%",
            padding: 12,
            marginBottom: 15,
          }}
        />

        <input
          type="password"
          placeholder="Senha"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          style={{
            width: "100%",
            padding: 12,
            marginBottom: 20,
          }}
        />

        <button
          style={{
            width: "100%",
            padding: 14,
            border: 0,
            borderRadius: 8,
            background: "#355343",
            color: "#fff",
            cursor: "pointer",
            fontWeight: 700,
          }}
        >
          Entrar
        </button>
      </form>
    </main>
  );
}