import {
  component$,
  useSignal,
  $,
} from "@qwik.dev/core";
import { convex } from "~/lib/convex";
import { useMutation, useQuery } from "~/lib/convex";
import { api } from "../../../convex/_generated/api";

export default component$(() => {
  const newMessage = useSignal("");
  const user = "You";

  // Use the new useQuery hook for fetching messages
  const { data: messages, isLoading, error } = useQuery(
    async (args: {}) => {
      return await convex.query(api.chat.getMessages, args);
    },
    {},
    { refetchInterval: 100 }
  );

  // Use the new useMutation hook for sending messages
  const { mutate: sendMessageMutation, isLoading: isSending } = useMutation(
    async (args: { user: string; body: string }) => {
      return await convex.mutation(api.chat.sendMessage, args);
    }
  );

  const sendMessage = $(async () => {
    if (!newMessage.value.trim()) return;
    
    try {
      await sendMessageMutation({
        user,
        body: newMessage.value,
      });
      newMessage.value = "";
    } catch (err) {
      console.error("Failed to send message:", err);
    }
  });

  return (
    <div>
      <h1>Chat</h1>
      {error && <div style={{ color: 'red' }}>Error: {error.message}</div>}
      {isLoading && <div>Loading messages...</div>}
      <ul>
        {messages?.map((msg, idx) => (
          <li key={idx}>
            <strong>{msg.user}</strong>: {msg.body}
          </li>
        ))}
      </ul>
      <input
        value={newMessage.value}
        onInput$={(e) =>
          (newMessage.value = (e.target as HTMLInputElement).value)
        }
        disabled={isSending}
      />
      <button onClick$={sendMessage} disabled={isSending}>
        {isSending ? "Sending..." : "Send"}
      </button>
    </div>
  );
});
