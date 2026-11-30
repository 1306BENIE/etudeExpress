import { apiClient, unwrap, ApiResponse } from "../config/api";
import { ChatMessage } from "../types/study";

const SESSION_KEY = "chatSessionId";

const getSessionId = (): string | undefined => sessionStorage.getItem(SESSION_KEY) ?? undefined;

const sessionHeaders = (): Record<string, string> => {
  const id = getSessionId();
  return id ? { "x-session-id": id } : {};
};

export const chatService = {
  async sendMessage(message: string, studyId?: string): Promise<ChatMessage> {
    const data = unwrap(
      await apiClient.post<ApiResponse<{ sessionId: string; message: ChatMessage }>>(
        "/chat/message",
        { message, ...(studyId ? { studyId } : {}) },
        { headers: sessionHeaders() }
      )
    );
    sessionStorage.setItem(SESSION_KEY, data.sessionId);
    return data.message;
  },

  async getChatHistory(studyId?: string): Promise<ChatMessage[]> {
    if (!getSessionId()) return [];
    return unwrap(
      await apiClient.get<ApiResponse<{ messages: ChatMessage[] }>>("/chat/history", {
        params: studyId ? { studyId } : {},
        headers: sessionHeaders(),
      })
    ).messages;
  },

  async clearChatHistory(): Promise<void> {
    await apiClient.delete("/chat/history", { headers: sessionHeaders() });
    sessionStorage.removeItem(SESSION_KEY);
  },
};
