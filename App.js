import { Reveal, Storefront } from "./Motion";
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  BackHandler,
} from "react-native";
import Storage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { createQueue } from "./queue";

const ink = "#122f30",
  green = "#006957",
  paper = "#f4f6f2";
const row = {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 8,
};
const card = {
  backgroundColor: "white",
  padding: 18,
  borderRadius: 17,
  gap: 10,
  borderWidth: 1,
  borderColor: "#dee6df",
};
const title = {
  fontSize: 32,
  fontWeight: "800",
  letterSpacing: -1,
  color: ink,
};
const small = { fontSize: 14, color: "#526766" };
const bold = { color: ink, fontWeight: "700", fontSize: 17 };
const input = {
  ...card,
  fontSize: 17,
  color: ink,
  borderRadius: 12,
  padding: 15,
};
function Button({ children, onPress, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: green,
        padding: 18,
        borderRadius: 15,
        opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
      })}
    >
      <Text style={{ ...bold, color: "white", textAlign: "center" }}>
        {children}
      </Text>
    </Pressable>
  );
}
function Link({ children, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={6}
      onPress={onPress}
      style={{ paddingVertical: 12 }}
    >
      <Text style={{ color: green, fontWeight: "700" }}>{children}</Text>
    </Pressable>
  );
}
export default function App() {
  const [visits, setVisits] = useState(null),
    [active, setActive] = useState(null);
  const [form, setForm] = useState(false),
    [shop, setShop] = useState(""),
    [note, setNote] = useState("");
  const [outcome, setOutcome] = useState(""),
    [saving, setSaving] = useState(false);
  const [online, setOnline] = useState(false),
    [fail, setFail] = useState(false);
  const [error, setError] = useState(""),
    [day, setDay] = useState(new Date().toDateString());
  const connected = useRef(false),
    reject = useRef(false),
    lock = useRef(false);
  const [queue] = useState(() =>
    createQueue(
      Storage,
      async (visit) => {
        await new Promise((resolve) => setTimeout(resolve, 800));
        if (!connected.current || reject.current) throw Error("Unavailable");
        // Local PUT stub. A repeated delivery replaces the same receipt.
        await Storage.setItem("receipt:" + visit.id, JSON.stringify(visit));
      },
      setVisits,
    ),
  );
  const sync = (force = false) =>
    queue
      .drain(() => connected.current, setActive, force)
      .catch(() =>
        setError(
          "Could not update sync status. Your saved visits are still on this device.",
        ),
      );
  const load = () =>
    queue
      .load()
      .then(() => setError(""))
      .catch(() => setError("Could not read visits. Try again."));
  useEffect(() => {
    load();
    if (Platform.OS === "web") {
      const refresh = () => {
        connected.current = navigator.onLine;
        setOnline(connected.current);
      };
      refresh();
      window.addEventListener("online", refresh);
      window.addEventListener("offline", refresh);
      return () => {
        window.removeEventListener("online", refresh);
        window.removeEventListener("offline", refresh);
      };
    }
    return NetInfo.addEventListener((state) => {
      connected.current =
        !!state.isConnected && state.isInternetReachable !== false;
      setOnline(connected.current);
    });
  }, []);
  useEffect(() => {
    if (!visits) return;
    sync();
    const timer = setInterval(() => {
      setDay(new Date().toDateString());
      sync();
    }, 1000);
    return () => clearInterval(timer);
  }, [!!visits, online]);
  useEffect(() => {
    if (!form) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!lock.current) setForm(false);
      return true;
    });
    return () => sub.remove();
  }, [form]);
  async function save() {
    if (lock.current || !shop.trim() || !outcome) return;
    lock.current = true;
    setSaving(true);
    try {
      await queue.add({ shop: shop.trim(), outcome, note: note.trim() });
      setShop("");
      setNote("");
      setOutcome("");
      setError("");
      setForm(false);
      sync();
    } catch {
      setError("Visit not saved. Check device storage and try again.");
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }
  const today = (visits || []).filter(
    (v) => new Date(v.time).toDateString() === day,
  );
  const pending = (visits || []).filter((v) => !v.synced).length;
  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: paper,
        paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
      }}
    >
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 540,
          alignSelf: "center",
          padding: 20,
          gap: 14,
        }}
      >
        <View style={row}>
          {form ? (
            <Link
              onPress={() => {
                if (!saving) setForm(false);
              }}
            >
              ‹ Back
            </Link>
          ) : (
            <Text style={{ ...bold, fontSize: 21, color: green }}>
              ◩ FieldLog
            </Text>
          )}
          <Text
            style={{
              ...small,
              backgroundColor: online ? "#dff4e6" : "#ffedcc",
              borderRadius: 20,
              paddingHorizontal: 12,
              paddingVertical: 7,
              color: online ? green : "#935400",
              fontWeight: "700",
            }}
          >
            ● {online ? "Online" : "Offline"}
          </Text>
        </View>
        {!!error && (
          <Text accessibilityRole="alert" style={{ color: "#a23220" }}>
            {error}
          </Text>
        )}
        {!visits ? (
          error ? (
            <Link onPress={load}>Retry loading</Link>
          ) : (
            <Text>Loading visits…</Text>
          )
        ) : form ? (
          <>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 14, paddingBottom: 14 }}
            >
              <Reveal>
                <Text style={title}>Log a visit</Text>
              </Reveal>
              <Text style={small}>Saved on this device, even offline.</Text>
              <Text style={bold}>Shop name</Text>
              <TextInput
                accessibilityLabel="Shop name"
                style={input}
                value={shop}
                onChangeText={setShop}
                maxLength={100}
                placeholder="Enter shop name"
              />
              <Text style={bold}>Outcome</Text>
              {["Order placed", "Follow up", "No order", "Shop closed"].map(
                (o) => (
                  <Pressable
                    key={o}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: o === outcome }}
                    onPress={() => setOutcome(o)}
                    style={{
                      ...input,
                      ...row,
                      borderColor: o === outcome ? green : "#dee6df",
                      backgroundColor: o === outcome ? "#def4e9" : "white",
                    }}
                  >
                    <Text style={{ fontSize: 16, color: ink }}>{o}</Text>
                    <Text style={{ color: green }}>
                      {o === outcome ? "●" : "○"}
                    </Text>
                  </Pressable>
                ),
              )}
              <Text style={bold}>
                Note <Text style={small}>(optional)</Text>
              </Text>
              <TextInput
                accessibilityLabel="Note"
                multiline
                style={{ ...input, minHeight: 90, textAlignVertical: "top" }}
                value={note}
                onChangeText={setNote}
                maxLength={500}
                placeholder="Anything to remember?"
              />
            </ScrollView>
            <Button
              disabled={saving || !shop.trim() || !outcome}
              onPress={save}
            >
              {saving ? "Saving…" : "Save visit"}
            </Button>
          </>
        ) : (
          <>
            <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 16 }}>
              <Text style={small}>
                {new Date().toLocaleDateString("en-GB", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </Text>
              <Text style={title}>Today’s visits</Text>
              <View
                style={{
                  ...card,
                  ...row,
                  backgroundColor: ink,
                  borderWidth: 0,
                }}
              >
                <View style={{ flex: 1, gap: 6 }}>
                  <Text
                    style={{
                      color: "#d2e7d9",
                      fontSize: 11,
                      fontWeight: "700",
                      letterSpacing: 1.6,
                    }}
                  >
                    SAVED TODAY
                  </Text>
                  <Reveal key={today.length}>
                    <Text
                      style={{
                        color: "#baff98",
                        fontSize: 38,
                        fontWeight: "800",
                      }}
                    >
                      {String(today.length).padStart(2, "0")}
                    </Text>
                  </Reveal>
                  <Text style={{ color: "white", fontSize: 13 }}>
                    {pending
                      ? pending + " pending · all days"
                      : "No pending visits"}
                    {!online ? " · Sync resumes online" : ""}
                  </Text>
                </View>
                <Storefront />
              </View>
              {pending > 0 && online && (
                <Link onPress={() => sync(true)}>Retry pending visits</Link>
              )}
              {!today.length && (
                <View
                  style={{ ...card, paddingVertical: 35, alignItems: "center" }}
                >
                  <Text style={bold}>Ready for your first stop?</Text>
                  <Text style={small}>
                    You can log visits without a signal.
                  </Text>
                </View>
              )}
              {today.map((v) => (
                <Reveal key={v.id} style={card}>
                  <View style={row}>
                    <Text style={{ ...bold, flex: 1 }}>{v.shop}</Text>
                    <Text style={small}>
                      {new Date(v.time).toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </Text>
                  </View>
                  <View style={{ ...row, flexWrap: "wrap" }}>
                    <Text
                      style={{
                        fontWeight: "600",
                        color: "#40595c",
                        fontSize: 14,
                      }}
                    >
                      {v.outcome}
                    </Text>
                    <Reveal
                      key={
                        v.synced
                          ? "done"
                          : active === v.id
                            ? "sending"
                            : "pending"
                      }
                      style={{
                        paddingVertical: 5,
                        paddingHorizontal: 10,
                        borderRadius: 18,
                        backgroundColor: v.synced ? "#ddf7e7" : "#fff0d6",
                      }}
                    >
                      <Text
                        accessibilityLiveRegion="polite"
                        style={{
                          fontWeight: "700",
                          fontSize: 12,
                          color: v.synced ? green : "#884605",
                        }}
                      >
                        {v.synced
                          ? "✓ Synced"
                          : active === v.id
                            ? "Syncing…"
                            : !online
                              ? "Saved offline"
                              : v.attempts
                                ? "Sync failed · Will retry"
                                : "Pending sync"}
                      </Text>
                    </Reveal>
                  </View>
                  {!!v.note && (
                    <Text style={{ ...small, lineHeight: 21 }}>{v.note}</Text>
                  )}
                </Reveal>
              ))}
              <Link
                onPress={() => {
                  reject.current = !reject.current;
                  setFail(reject.current);
                  if (!reject.current) sync(true);
                }}
              >
                {fail ? "Demo · Restore sync" : "Demo · Simulate sync failure"}
              </Link>
            </ScrollView>
            <Button onPress={() => setForm(true)}>＋ Log visit</Button>
          </>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
