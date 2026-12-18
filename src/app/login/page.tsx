import Link from "next/link";
import { Soup } from "lucide-react";
import LoginForm from "@/app/login/login-form";

export default function LoginPage() {
  return (
    <main className="login-page">
      <Link className="brand login-brand" href="/" aria-label="Family Table home">
        <span className="brand-mark"><Soup size={21} strokeWidth={1.8} /></span>
        <span className="brand-name">family<span>table</span></span>
      </Link>
      <section className="login-card">
        <p className="eyebrow">Good to have you back</p>
        <h1>Come on in.</h1>
        <p className="page-description">
          Sign in to your family’s table and pick up where you left off.
        </p>
        <LoginForm />
      </section>
      <p className="login-footnote">
        Household accounts are created by an administrator.
      </p>
    </main>
  );
}
