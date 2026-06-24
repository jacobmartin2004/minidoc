import Underline from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Heading1,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Underline as UnderlineIcon,
} from "lucide-react";
import { useEffect } from "react";
import type { ReactNode } from "react";

type RichTextEditorProps = {
  editable?: boolean;
  onChange: (content: Record<string, unknown>) => void;
  value: Record<string, unknown>;
};

type ToolbarButtonProps = {
  active?: boolean;
  disabled?: boolean;
  label: string;
  onClick: () => void;
  children: ReactNode;
};

function ToolbarButton({ active, disabled, label, onClick, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl border px-3 py-2 transition ${
        active
          ? "border-amber-500 bg-amber-100 text-amber-900"
          : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50"
      } disabled:cursor-not-allowed disabled:opacity-50`}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}

export function RichTextEditor({ editable = true, onChange, value }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2],
        },
      }),
      Underline,
    ],
    content: value,
    editable,
    immediatelyRender: false,
    onUpdate: ({ editor: activeEditor }) => {
      onChange(activeEditor.getJSON() as Record<string, unknown>);
    },
    editorProps: {
      attributes: {
        class:
          "min-h-[24rem] rounded-b-3xl bg-white px-6 py-6 text-stone-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]",
      },
    },
  });

  useEffect(() => {
    if (!editor) {
      return;
    }

    const currentContent = JSON.stringify(editor.getJSON());
    const nextContent = JSON.stringify(value);

    if (currentContent !== nextContent) {
      editor.commands.setContent(value, { emitUpdate: false });
    }

    editor.setEditable(editable);
  }, [editor, editable, value]);

  if (!editor) {
    return (
      <div className="rounded-3xl border border-stone-200 bg-white p-6 text-stone-500 shadow-sm">
        Loading editor...
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-stone-200/80 bg-white/85 shadow-[0_20px_60px_rgba(18,20,23,0.08)] backdrop-blur">
      <div className="flex flex-wrap gap-2 border-b border-stone-200 bg-stone-50/80 px-4 py-3">
        <ToolbarButton
          label="Bold"
          disabled={!editable}
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold size={16} />
        </ToolbarButton>
        <ToolbarButton
          label="Italic"
          disabled={!editable}
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic size={16} />
        </ToolbarButton>
        <ToolbarButton
          label="Underline"
          disabled={!editable}
          active={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon size={16} />
        </ToolbarButton>
        <ToolbarButton
          label="Heading 1"
          disabled={!editable}
          active={editor.isActive("heading", { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          <Heading1 size={16} />
        </ToolbarButton>
        <ToolbarButton
          label="Heading 2"
          disabled={!editable}
          active={editor.isActive("heading", { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 size={16} />
        </ToolbarButton>
        <ToolbarButton
          label="Bullet List"
          disabled={!editable}
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List size={16} />
        </ToolbarButton>
        <ToolbarButton
          label="Numbered List"
          disabled={!editable}
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered size={16} />
        </ToolbarButton>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
