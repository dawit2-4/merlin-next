import React from "react";
import { LoginScreen } from "@/components/flow/LoginScreen";

export default function LoginPage({
  searchParams,
}: {
  searchParams?: { tab?: string; [key: string]: string | string[] | undefined };
}) {
  const isSignup =
    searchParams?.tab === "signup" || searchParams?.tab === "register";

  return <LoginScreen initialTab={isSignup ? "signup" : "signin"} />;
}
