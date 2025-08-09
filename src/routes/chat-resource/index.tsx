import {
  component$,
  useSignal,
  useStore,
  $,
  useResource$,
  Resource,
} from "@qwik.dev/core";
import { convex } from "~/lib/convex";
import { api } from "../../../convex/_generated/api";

export default component$(() => {
  const messages = useStore<{ user: string; body: string }[]>([]);
  const newMessage = useSignal("");
  const user = "You";

  const messagesResource = useResource$(async () => {
    const result = await convex.query(api.chat.getMessages, {});
    return result;
  });

  const sendMessage = $(async () => {
    console.log("Sending message:", newMessage.value);
    await convex.mutation(api.chat.sendMessage, {
      user,
      body: newMessage.value,
    });
    newMessage.value = "";
  });

  return (
    <div>
      <h1>Chat</h1>
      <ul>
        <Resource
          value={messagesResource}
          onResolved={(messages) => (
            <>
              {messages?.map((msg, idx) => (
                <li key={idx}>
                  <strong>{msg.user}</strong>: {msg.body}
                </li>
              ))}
            </>
          )}
        />
      </ul>
      <input
        value={newMessage.value}
        onInput$={(e) =>
          (newMessage.value = (e.target as HTMLInputElement).value)
        }
      />
      <button onClick$={sendMessage}>Send</button>
    </div>
  );
});
