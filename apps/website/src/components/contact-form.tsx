"use client";

import { FormEvent, useState } from "react";

type FormState = "idle" | "sending" | "success" | "error";
const apiBase = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");

export function ContactForm() {
  const [state, setState] = useState<FormState>("idle");
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setState("sending"); setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const body = { fullName: String(form.get("fullName")||""), organization: String(form.get("organization")||""), email: String(form.get("email")||""), phone: String(form.get("phone")||""), subject: String(form.get("subject")||""), message: String(form.get("message")||""), consent: form.get("consent") === "on" };
    try {
      const csrfResponse = await fetch(`${apiBase}/api/v1/auth/csrf`, { credentials: "include" });
      if (!csrfResponse.ok) throw new Error("Không kết nối được máy chủ. Vui lòng thử lại.");
      const csrf = await csrfResponse.json() as { token: string; headerName: string };
      const response = await fetch(`${apiBase}/api/v1/contact-requests`, { method:"POST", credentials:"include", headers:{"content-type":"application/json",[csrf.headerName]:csrf.token}, body:JSON.stringify(body) });
      if (!response.ok) { const result=await response.json().catch(()=>null); throw new Error(result?.detail||result?.message||"Gửi yêu cầu chưa thành công. Vui lòng thử lại."); }
      formElement.reset(); setState("success"); setMessage("Yêu cầu đã được ghi nhận.");
    } catch(error) { setState("error"); setMessage(error instanceof Error?error.message:"Gửi yêu cầu chưa thành công."); }
  }
  return <form className="contact-form" onSubmit={submit}>
    <label>Họ và tên<input name="fullName" autoComplete="name" maxLength={160} required /></label>
    <label>Đơn vị<input name="organization" autoComplete="organization" maxLength={190} /></label>
    <div className="form-row"><label>Email<input name="email" type="email" autoComplete="email" maxLength={190} /></label><label>Điện thoại<input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label></div>
    <label>Chủ đề<input name="subject" maxLength={255} required /></label>
    <label>Nội dung<textarea name="message" maxLength={5000} rows={5} required /></label>
    <label className="consent"><input type="checkbox" name="consent" required /> Tôi đồng ý để Phú Mỹ TSC xử lý thông tin liên hệ nhằm phản hồi yêu cầu này.</label>
    <button className="button button-orange" type="submit" disabled={state === "sending"}>{state === "sending" ? "ĐANG GỬI…" : "GỬI YÊU CẦU ↗"}</button>
    {message && <p role="status" className={state === "error" ? "form-error" : "form-success"}>{message}</p>}
  </form>;
}
