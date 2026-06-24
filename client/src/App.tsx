import { Upload, Plus, Share2, Trash2, Users } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { api } from "./api";
import { RichTextEditor } from "./components/RichTextEditor";
import { CURRENT_USER_STORAGE_KEY } from "./constants";
import type { DocumentLists, DocumentRecord, User } from "./types";

function formatUpdatedAt(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function App() {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [documents, setDocuments] = useState<DocumentLists>({ myDocuments: [], sharedDocuments: [] });
  const [activeDocumentId, setActiveDocumentId] = useState("");
  const [activeDocument, setActiveDocument] = useState<DocumentRecord | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [editorContent, setEditorContent] = useState<Record<string, unknown>>({
    type: "doc",
    content: [{ type: "paragraph" }],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [shareUserId, setShareUserId] = useState("");
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const currentUser = useMemo(
    () => users.find((user) => user.id === currentUserId) ?? null,
    [currentUserId, users],
  );

  useEffect(() => {
    async function loadUsers() {
      try {
        const nextUsers = await api.getUsers();
        setUsers(nextUsers);

        const storedUser = window.localStorage.getItem(CURRENT_USER_STORAGE_KEY);
        const fallbackUserId = nextUsers[0]?.id ?? "";
        const nextUserId =
          storedUser && nextUsers.some((user) => user.id === storedUser) ? storedUser : fallbackUserId;

        setCurrentUserId(nextUserId);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Failed to load users");
      }
    }

    loadUsers();
  }, []);

  useEffect(() => {
    if (!currentUserId) {
      return;
    }

    window.localStorage.setItem(CURRENT_USER_STORAGE_KEY, currentUserId);
  }, [currentUserId]);

  useEffect(() => {
    if (!currentUserId) {
      return;
    }

    async function loadDocuments() {
      setIsLoading(true);
      setError("");

      try {
        const nextDocuments = await api.getDocuments(currentUserId);
        setDocuments(nextDocuments);

        const all = [...nextDocuments.myDocuments, ...nextDocuments.sharedDocuments];
        const nextActiveId = all.some((document) => document.id === activeDocumentId)
          ? activeDocumentId
          : all[0]?.id ?? "";

        if (nextActiveId) {
          const doc = all.find((item) => item.id === nextActiveId) ?? null;
          setActiveDocumentId(nextActiveId);
          setActiveDocument(doc);
          setDraftTitle(doc?.title ?? "");
          setEditorContent((doc?.content as Record<string, unknown>) ?? { type: "doc", content: [] });
        } else {
          setActiveDocumentId("");
          setActiveDocument(null);
          setDraftTitle("");
          setEditorContent({ type: "doc", content: [{ type: "paragraph" }] });
        }
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Failed to load documents");
      } finally {
        setIsLoading(false);
      }
    }

    loadDocuments();
  }, [currentUserId]);

  useEffect(() => {
    if (!activeDocument || !currentUserId) {
      return;
    }

    const titleChanged = draftTitle.trim() !== activeDocument.title;
    const contentChanged = JSON.stringify(editorContent) !== JSON.stringify(activeDocument.content);

    if (!titleChanged && !contentChanged) {
      return;
    }

    setSaveMessage("Saving...");
    const timeoutId = window.setTimeout(async () => {
      try {
        setIsSaving(true);
        const updated = await api.updateDocument(currentUserId, activeDocument.id, {
          title: draftTitle.trim() || "Untitled Document",
          content: editorContent,
        });

        setActiveDocument(updated);
        setDraftTitle(updated.title);
        syncDocumentLists(updated);
        setSaveMessage("All changes saved");
      } catch (saveError) {
        setError(saveError instanceof Error ? saveError.message : "Failed to save document");
        setSaveMessage("Save failed");
      } finally {
        setIsSaving(false);
      }
    }, 700);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [activeDocument, currentUserId, draftTitle, editorContent]);

  function syncDocumentLists(document: DocumentRecord) {
    setDocuments((currentDocuments) => ({
      myDocuments: currentDocuments.myDocuments
        .map((item) => (item.id === document.id ? document : item))
        .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)),
      sharedDocuments: currentDocuments.sharedDocuments
        .map((item) => (item.id === document.id ? document : item))
        .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)),
    }));
  }

  async function refreshDocuments(selectDocumentId?: string) {
    if (!currentUserId) {
      return;
    }

    const nextDocuments = await api.getDocuments(currentUserId);
    setDocuments(nextDocuments);
    const all = [...nextDocuments.myDocuments, ...nextDocuments.sharedDocuments];
    const nextActive = all.find((document) => document.id === (selectDocumentId ?? activeDocumentId)) ?? null;

    setActiveDocumentId(nextActive?.id ?? "");
    setActiveDocument(nextActive);
    setDraftTitle(nextActive?.title ?? "");
    setEditorContent((nextActive?.content as Record<string, unknown>) ?? { type: "doc", content: [] });
  }

  async function handleCreateDocument() {
    if (!currentUserId) {
      return;
    }

    try {
      const created = await api.createDocument(currentUserId);
      setDocuments((currentDocuments) => ({
        ...currentDocuments,
        myDocuments: [created, ...currentDocuments.myDocuments],
      }));
      setActiveDocument(created);
      setActiveDocumentId(created.id);
      setDraftTitle(created.title);
      setEditorContent(created.content as Record<string, unknown>);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Failed to create document");
    }
  }

  async function handleDeleteDocument() {
    if (!activeDocument || !currentUserId) {
      return;
    }

    const confirmed = window.confirm(`Delete "${activeDocument.title}"?`);
    if (!confirmed) {
      return;
    }

    try {
      await api.deleteDocument(currentUserId, activeDocument.id);
      await refreshDocuments("");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Failed to delete document");
    }
  }

  async function handleShareDocument() {
    if (!activeDocument || !currentUserId || !shareUserId) {
      return;
    }

    try {
      const updated = await api.shareDocument(currentUserId, activeDocument.id, shareUserId);
      setActiveDocument(updated);
      syncDocumentLists(updated);
      setShareUserId("");
    } catch (shareError) {
      setError(shareError instanceof Error ? shareError.message : "Failed to share document");
    }
  }

  async function handleUpload(file: File) {
    if (!currentUserId) {
      return;
    }

    if (!/\.(txt|md)$/i.test(file.name)) {
      setError("Only .txt and .md files are supported");
      return;
    }

    try {
      const created = await api.uploadDocument(currentUserId, file);
      setDocuments((currentDocuments) => ({
        ...currentDocuments,
        myDocuments: [created, ...currentDocuments.myDocuments],
      }));
      setActiveDocument(created);
      setActiveDocumentId(created.id);
      setDraftTitle(created.title);
      setEditorContent(created.content as Record<string, unknown>);
      setError("");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Failed to upload document");
    }
  }

  const availableShareTargets = users.filter(
    (user) =>
      user.id !== currentUserId &&
      user.id !== activeDocument?.ownerId &&
      !activeDocument?.shares.some((share) => share.userId === user.id),
  );

  const canShare = activeDocument?.ownerId === currentUserId;
  const allDocuments = [...documents.myDocuments, ...documents.sharedDocuments];

  return (
    <div className="min-h-screen bg-transparent p-4 text-stone-800 md:p-6">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-7xl flex-col overflow-hidden rounded-[2rem] border border-white/60 bg-white/65 shadow-[0_25px_80px_rgba(15,23,42,0.12)] backdrop-blur xl:flex-row">
        <aside className="w-full border-b border-stone-200/80 bg-[#16302b] px-5 py-5 text-stone-100 xl:w-80 xl:border-b-0 xl:border-r">
          <div className="mb-6">
            <p className="text-xs uppercase tracking-[0.3em] text-emerald-200/70">MiniDoc</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Collaborative writing for the demo flow.</h1>
          </div>

          <label className="mb-5 block text-sm text-emerald-50/90">
            Current account
            <select
              value={currentUserId}
              onChange={(event) => setCurrentUserId(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-emerald-100/15 bg-white/10 px-4 py-3 text-base text-white outline-none ring-0"
            >
              {users.map((user) => (
                <option key={user.id} value={user.id} className="text-stone-900">
                  {user.name} ({user.email})
                </option>
              ))}
            </select>
          </label>

          <div className="mb-6 flex gap-3">
            <button
              type="button"
              onClick={handleCreateDocument}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-4 py-3 font-medium text-stone-900 transition hover:bg-amber-300"
            >
              <Plus size={18} />
              Create Document
            </button>
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="flex items-center justify-center rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-white transition hover:bg-white/15"
            >
              <Upload size={18} />
            </button>
            <input
              ref={uploadInputRef}
              type="file"
              accept=".txt,.md,text/plain,text/markdown"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  void handleUpload(file);
                }

                event.target.value = "";
              }}
            />
          </div>

          <section className="mb-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-100/60">
                My Documents
              </h2>
              <span className="text-xs text-emerald-100/60">{documents.myDocuments.length}</span>
            </div>
            <div className="space-y-2">
              {documents.myDocuments.map((document) => (
                <button
                  key={document.id}
                  type="button"
                  onClick={() => {
                    setActiveDocument(document);
                    setActiveDocumentId(document.id);
                    setDraftTitle(document.title);
                    setEditorContent(document.content as Record<string, unknown>);
                  }}
                  className={`w-full rounded-2xl px-4 py-3 text-left transition ${
                    activeDocumentId === document.id ? "bg-white text-stone-900" : "bg-white/8 hover:bg-white/14"
                  }`}
                >
                  <div className="font-medium">{document.title}</div>
                  <div className="mt-1 text-xs opacity-70">{formatUpdatedAt(document.updatedAt)}</div>
                </button>
              ))}
              {!documents.myDocuments.length && <p className="text-sm text-emerald-50/70">No personal documents yet.</p>}
            </div>
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-100/60">
                Shared With Me
              </h2>
              <span className="text-xs text-emerald-100/60">{documents.sharedDocuments.length}</span>
            </div>
            <div className="space-y-2">
              {documents.sharedDocuments.map((document) => (
                <button
                  key={document.id}
                  type="button"
                  onClick={() => {
                    setActiveDocument(document);
                    setActiveDocumentId(document.id);
                    setDraftTitle(document.title);
                    setEditorContent(document.content as Record<string, unknown>);
                  }}
                  className={`w-full rounded-2xl px-4 py-3 text-left transition ${
                    activeDocumentId === document.id ? "bg-white text-stone-900" : "bg-white/8 hover:bg-white/14"
                  }`}
                >
                  <div className="font-medium">{document.title}</div>
                  <div className="mt-1 text-xs opacity-70">Owner: {document.owner?.name ?? "Unknown"}</div>
                </button>
              ))}
              {!documents.sharedDocuments.length && <p className="text-sm text-emerald-50/70">No shared documents yet.</p>}
            </div>
          </section>
        </aside>

        <main className="flex min-h-[60vh] flex-1 flex-col bg-stone-50/60">
          <header className="border-b border-stone-200/80 bg-white/60 px-5 py-5 backdrop-blur md:px-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex-1">
                <input
                  value={draftTitle}
                  onChange={(event) => setDraftTitle(event.target.value)}
                  disabled={!activeDocument}
                  placeholder="Untitled Document"
                  className="w-full border-none bg-transparent text-3xl font-semibold tracking-tight text-stone-900 outline-none placeholder:text-stone-400 disabled:cursor-not-allowed"
                />
                <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-stone-500">
                  <span>{currentUser ? `Signed in as ${currentUser.email}` : "Select a user"}</span>
                  <span>{isSaving ? "Saving…" : saveMessage || "Ready"}</span>
                  {activeDocument && <span>Updated {formatUpdatedAt(activeDocument.updatedAt)}</span>}
                </div>
              </div>

              {activeDocument && (
                <div className="flex flex-wrap gap-3">
                  <div className="flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-3 py-2">
                    <Users size={16} className="text-stone-500" />
                    <span className="text-sm text-stone-600">
                      {activeDocument.ownerId === currentUserId
                        ? `${activeDocument.shares.length} shared`
                        : `Shared by ${activeDocument.owner?.name ?? "owner"}`}
                    </span>
                  </div>

                  {canShare && (
                    <div className="flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-3 py-2">
                      <select
                        value={shareUserId}
                        onChange={(event) => setShareUserId(event.target.value)}
                        className="rounded-xl border border-stone-200 px-3 py-2 text-sm text-stone-700 outline-none"
                      >
                        <option value="">Share with...</option>
                        {availableShareTargets.map((user) => (
                          <option key={user.id} value={user.id}>
                            {user.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleShareDocument}
                        disabled={!shareUserId}
                        className="flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:bg-stone-300"
                      >
                        <Share2 size={16} />
                        Share
                      </button>
                    </div>
                  )}

                  {activeDocument.ownerId === currentUserId && (
                    <button
                      type="button"
                      onClick={handleDeleteDocument}
                      className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-100"
                    >
                      <Trash2 size={16} />
                      Delete
                    </button>
                  )}
                </div>
              )}
            </div>

            {activeDocument?.shares.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {activeDocument.shares.map((share) => (
                  <span
                    key={share.id}
                    className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800"
                  >
                    {share.user.name} can edit
                  </span>
                ))}
              </div>
            ) : null}
          </header>

          <section className="flex-1 px-5 py-5 md:px-8 md:py-8">
            {error ? (
              <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            ) : null}

            {isLoading ? (
              <div className="rounded-3xl border border-dashed border-stone-300 bg-white/60 p-10 text-center text-stone-500">
                Loading documents...
              </div>
            ) : !allDocuments.length ? (
              <div className="rounded-[2rem] border border-dashed border-stone-300 bg-white/70 p-10 text-center shadow-sm">
                <h3 className="text-2xl font-semibold text-stone-900">Create your first document</h3>
                <p className="mt-2 text-stone-600">Start blank or import a `.txt` or `.md` file into the editor.</p>
                <button
                  type="button"
                  onClick={handleCreateDocument}
                  className="mt-6 rounded-2xl bg-stone-900 px-5 py-3 font-medium text-white transition hover:bg-stone-700"
                >
                  New Document
                </button>
              </div>
            ) : activeDocument ? (
              <RichTextEditor
                editable
                value={editorContent}
                onChange={(content) => {
                  setEditorContent(content);
                  setError("");
                }}
              />
            ) : null}
          </section>
        </main>
      </div>
    </div>
  );
}

export default App;
