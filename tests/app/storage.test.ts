import { afterEach, describe, expect, test, vi } from "vitest";

// @ts-expect-error Browser app modules are plain JavaScript.
const { loadStoredRooms, saveStoredRooms } = (await import("../../app/scripts/storage.mjs")) as {
  loadStoredRooms: () => Array<{ roomId: string }>;
  saveStoredRooms: (rooms: Map<string, Record<string, unknown>>) => void;
};

const storedRoom = {
  roomId: "room-1",
  keyString: "key-1",
  sessionToken: "token-1",
  participantId: "participant-1",
  participantName: "Grey Moose 53",
  signingPublicKey: { kty: "EC", crv: "P-256", x: "x", y: "y" },
  signingPrivateKey: { kty: "EC" },
  sendChainId: "chain-1",
  sendChainKey: "chain-key-1",
  sendMessageIndex: 3,
  expiresAt: new Date(Date.now() + 60_000).toISOString(),
  participants: [],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("room storage", () => {
  test("does not throw when persistence fails (quota exceeded)", () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    });

    expect(() => saveStoredRooms(new Map([["room-1", storedRoom]]))).not.toThrow();
  });

  test("returns an empty list for corrupt stored rooms", () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => "{not valid json",
      setItem: () => undefined,
    });

    expect(loadStoredRooms()).toEqual([]);
  });

  test("drops expired rooms when loading", () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () =>
        JSON.stringify([
          storedRoom,
          { ...storedRoom, roomId: "room-2", expiresAt: new Date(0).toISOString() },
        ]),
      setItem: () => undefined,
    });

    expect(loadStoredRooms().map((room) => room.roomId)).toEqual(["room-1"]);
  });
});
