export type User = {
  id: string;
  email: string;
  name: string;
};

export type ShareRecord = {
  id: string;
  userId: string;
  createdAt: string;
  user: User;
};

export type DocumentRecord = {
  id: string;
  title: string;
  content: Record<string, unknown>;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  owner?: User;
  shares: ShareRecord[];
};

export type DocumentLists = {
  myDocuments: DocumentRecord[];
  sharedDocuments: DocumentRecord[];
};
