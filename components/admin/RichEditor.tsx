"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold, Italic, Strikethrough, Heading2, Heading3, List, ListOrdered, Quote, Minus, Link2, ImageIcon, Undo2, Redo2,
} from "lucide-react";
import type { ReactNode } from "react";
import type { RichDoc } from "@/lib/richtext";

type Props = { initial: RichDoc; onChange: (doc: RichDoc) => void };

function Btn({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`rounded-lg p-2 transition hover:bg-card ${active ? "bg-card text-accent" : "text-muted"}`}
    >
      {children}
    </button>
  );
}

export function RichEditor({ initial, onChange }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false } }),
      Image,
      Placeholder.configure({ placeholder: "متن مقاله را اینجا بنویس…" }),
    ],
    content: initial,
    immediatelyRender: false,
    editorProps: { attributes: { dir: "rtl", class: "rich text-lg leading-loose" } },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as RichDoc),
  });

  if (!editor) return <div className="min-h-72 rounded-xl border border-steel/40 bg-surface" />;

  const setLink = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("آدرس لینک (خالی = حذف لینک)", prev ?? "https://");
    if (url === null) return;
    if (url.trim() === "") editor.chain().focus().extendMarkRange("link").unsetLink().run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };
  const addImage = () => {
    const src = window.prompt("آدرس تصویر (https://…)");
    if (src && src.trim()) editor.chain().focus().setImage({ src: src.trim() }).run();
  };

  return (
    <div className="rounded-xl border border-steel/40 bg-surface">
      <div className="flex flex-wrap gap-1 border-b border-steel/30 p-2" dir="ltr">
        <Btn label="پررنگ" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={18} /></Btn>
        <Btn label="مورب" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={18} /></Btn>
        <Btn label="خط‌خورده" active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough size={18} /></Btn>
        <Btn label="عنوان بزرگ" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={18} /></Btn>
        <Btn label="عنوان کوچک" active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 size={18} /></Btn>
        <Btn label="لیست" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={18} /></Btn>
        <Btn label="لیست شماره‌دار" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={18} /></Btn>
        <Btn label="نقل‌قول" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={18} /></Btn>
        <Btn label="خط جداکننده" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus size={18} /></Btn>
        <Btn label="لینک" active={editor.isActive("link")} onClick={setLink}><Link2 size={18} /></Btn>
        <Btn label="تصویر" onClick={addImage}><ImageIcon size={18} /></Btn>
        <Btn label="بازگرداندن" onClick={() => editor.chain().focus().undo().run()}><Undo2 size={18} /></Btn>
        <Btn label="تکرار" onClick={() => editor.chain().focus().redo().run()}><Redo2 size={18} /></Btn>
      </div>
      <div className="rich-editor p-4">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
