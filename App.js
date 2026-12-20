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
import { Image, Modal, ActivityIndicator } from "react-native";
import { useFonts } from "expo-font";
import {
  ArrowLeft,
  Plus,
  Check,
  Camera,
  ImagePlus,
  CloudCheck,
  CloudOff,
  Signal,
  Store,
  ShoppingBag,
  Clock3,
  DoorClosed,
  MinusCircle,
  SlidersHorizontal,
  RefreshCw,
  X,
} from "lucide-react-native";
import Street, { Mark } from "./Street";
import { Reveal } from "./Motion";
import { choosePhoto, persistVisit } from "./photos";

const ink = "#142e2c",
  accent = "#c84320",
  muted = "#596c6a",
  line = "#e2e5e0",
  paper = "#fff7e9";
const row = { flexDirection: "row", alignItems: "center", gap: 10 };
const split = { ...row, justifyContent: "space-between" };
const font = (fontSize = 15, color = ink, fontFamily = "Medium") => ({
  fontSize,
  color,
  fontFamily,
  letterSpacing: fontSize > 22 ? -1.2 : -0.2,
});
const label = font(15, ink, "Bold");
const heading = font(34, ink, "Heavy");
const surface = {
  backgroundColor: "#fff",
  borderWidth: 1,
  borderColor: line,
  borderRadius: 15,
  padding: 14,
};
const options = [
  ["Order placed", ShoppingBag],
  ["Follow up", Clock3],
  ["No order", MinusCircle],
  ["Shop closed", DoorClosed],
];
function Action({ name, Icon, onPress, disabled, primary = false }) {
  const color = primary ? "white" : ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        ...row,
        justifyContent: "center",
        borderRadius: 16,
        backgroundColor: primary ? ink : "#f1f4f0",
        minHeight: primary ? 56 : 48,
        paddingHorizontal: 12,
        opacity: disabled ? 0.48 : pressed ? 0.75 : 1,
      })}
    >
      <Icon size={20} color={color} />
      <Text style={font(primary ? 17 : 14, color, "Bold")}>{name}</Text>
    </Pressable>
  );
}
function Tool({ name, Icon, onPress }) {
  return (
    <Pressable
      accessibilityLabel={name}
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={5}
      style={{
        width: 40,
        height: 40,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 20,
        backgroundColor: "#ffffffcc",
        borderColor: "#00000012",
        borderWidth: 1,
      }}
    >
      <Icon size={19} color={ink} />
    </Pressable>
  );
}
function Field(props) {
  const [focused, set] = useState(false);
  return (
    <TextInput
      placeholderTextColor="#74817f"
      {...props}
      onFocus={() => set(true)}
      onBlur={() => set(false)}
      style={{
        ...surface,
        ...font(16),
        borderColor: focused ? ink : line,
        minHeight: props.multiline ? 88 : 54,
        textAlignVertical: props.multiline ? "top" : "center",
      }}
    />
  );
}
function Entry({ v, active, online, open }) {
  const [expanded, set] = useState(false);
  const state = v.synced
    ? "Synced"
    : active === v.id
      ? "Syncing…"
      : !online
        ? "Saved offline"
        : v.attempts
          ? "Sync failed · Will retry"
          : "Pending sync";
  const color = v.synced ? "#137258" : "#99500c";
  const Glyph = v.synced ? CloudCheck : CloudOff;
  return (
    <Reveal
      style={{
        paddingVertical: 18,
        borderBottomWidth: 1,
        borderColor: line,
        gap: 10,
      }}
    >
      <View style={{ ...row, alignItems: "flex-start", gap: 13 }}>
        {v.photo ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View shop photo"
            onPress={() => open(v.photo)}
          >
            <Image
              source={{ uri: v.photo }}
              style={{ width: 56, height: 60, borderRadius: 14 }}
            />
          </Pressable>
        ) : (
          <View
            style={{
              padding: 13,
              backgroundColor: "#f6f2ea",
              borderRadius: 15,
            }}
          >
            <Store size={23} color="#855435" />
          </View>
        )}
        <View style={{ flex: 1, gap: 5 }}>
          <View style={split}>
            <Text style={{ ...font(17, ink, "Heavy"), flex: 1 }}>{v.shop}</Text>
            <Text style={font(12, muted)}>
              {new Date(v.time).toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </Text>
          </View>
          <Text style={font(14, muted)}>{v.outcome}</Text>
          {!!v.note && (
            <Pressable onPress={() => set(!expanded)}>
              <Text
                numberOfLines={expanded ? undefined : 2}
                style={{ ...font(14, muted), lineHeight: 21 }}
              >
                {v.note}
              </Text>
            </Pressable>
          )}
          <Reveal key={state} style={{ ...row, gap: 6, marginTop: 3 }}>
            {active === v.id ? (
              <ActivityIndicator size="small" color={color} />
            ) : (
              <Glyph size={16} color={color} />
            )}
            <Text
              accessibilityLiveRegion="polite"
              style={font(13, color, "Bold")}
            >
              {state}
            </Text>
          </Reveal>
        </View>
      </View>
    </Reveal>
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
        await Storage.setItem(
          "receipt:" + visit.id,
          JSON.stringify({
            ...visit,
            photo: visit.photo ? "attached locally" : null,
          }),
        );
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
      await persistVisit(
        queue,
        { shop: shop.trim(), outcome, note: note.trim() },
        photo,
      );
      setPhoto(null);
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
  const [fonts, failed] = useFonts({
    Medium: require("@expo-google-fonts/manrope/500Medium/Manrope_500Medium.ttf"),
    Bold: require("@expo-google-fonts/manrope/700Bold/Manrope_700Bold.ttf"),
    Heavy: require("@expo-google-fonts/manrope/800ExtraBold/Manrope_800ExtraBold.ttf"),
  });
  const [photo, setPhoto] = useState(null),
    [preview, open] = useState(null),
    [tools, show] = useState(false),
    [picking, setPicking] = useState(false);
  async function pick(camera) {
    setPicking(true);
    try {
      const selected = await choosePhoto(camera);
      if (selected) setPhoto(selected);
      setError("");
    } catch {
      setError(
        "Cannot open photo. Check permissions or choose a different image.",
      );
    } finally {
      setPicking(false);
    }
  }
  if (!fonts && !failed) return <ActivityIndicator style={{ flex: 1 }} />;
  const Network = online ? Signal : CloudOff;
  const tone = online ? "#11634e" : "#9c4514";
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
          backgroundColor: "white",
        }}
      >
        <View
          style={{
            ...split,
            paddingHorizontal: 20,
            paddingVertical: 12,
            backgroundColor: paper,
          }}
        >
          {form ? (
            <Tool
              name="Back"
              Icon={ArrowLeft}
              onPress={() => {
                if (!saving && !picking) setForm(false);
              }}
            />
          ) : (
            <View style={{ ...row, gap: 6 }}>
              <Mark />
              <Text style={font(21, ink, "Heavy")}>FieldLog</Text>
            </View>
          )}
          <View style={row}>
            <Network size={17} color={tone} />
            <Text style={font(13, tone, "Bold")}>
              {online ? "Online" : "Offline"}
            </Text>
            {!form && (
              <Tool
                name="Sync settings"
                Icon={SlidersHorizontal}
                onPress={() => show(!tools)}
              />
            )}
          </View>
        </View>
        {!!error && (
          <Text
            accessibilityRole="alert"
            style={{ ...font(14, accent), padding: 12 }}
          >
            {error}
          </Text>
        )}
        {!visits ? (
          error ? (
            <Action Icon={RefreshCw} name="Retry loading" onPress={load} />
          ) : (
            <ActivityIndicator />
          )
        ) : (
          <>
            {form ? (
              <ScrollView
                key="form"
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: 24 }}
              >
                <View
                  style={{
                    backgroundColor: paper,
                    padding: 22,
                    paddingTop: 10,
                    marginBottom: 20,
                    gap: 5,
                  }}
                >
                  <Reveal>
                    <Text style={heading}>Log a visit</Text>
                  </Reveal>
                  <Text style={font(14, muted)}>
                    Saved on this device, even without signal.
                  </Text>
                </View>
                <View style={{ gap: 10, paddingHorizontal: 20 }}>
                  <Text style={label}>Shop name</Text>
                  <Field
                    accessibilityLabel="Shop name"
                    value={shop}
                    onChangeText={setShop}
                    placeholder="Enter shop name"
                    maxLength={100}
                  />
                  <Text style={{ ...label, marginTop: 8 }}>Outcome</Text>
                  <View style={{ ...row, flexWrap: "wrap" }}>
                    {options.map(([name, Icon]) => {
                      const selected = outcome === name;
                      return (
                        <Pressable
                          key={name}
                          accessibilityRole="radio"
                          accessibilityLabel={name}
                          accessibilityState={{ checked: selected }}
                          onPress={() => setOutcome(name)}
                          style={{
                            ...surface,
                            ...row,
                            flexBasis: "46%",
                            flexGrow: 1,
                            minHeight: 58,
                            paddingHorizontal: 10,
                            gap: 7,
                            backgroundColor: selected ? "#fff1e8" : "white",
                            borderColor: selected ? accent : line,
                          }}
                        >
                          <Icon size={18} color={selected ? accent : muted} />
                          <Text
                            style={{
                              ...font(14, selected ? accent : ink, "Bold"),
                              flex: 1,
                            }}
                          >
                            {name}
                          </Text>
                          {selected && <Check size={15} color={accent} />}
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={{ ...split, marginTop: 8 }}>
                    <Text style={label}>
                      Note <Text style={font(13, muted)}>· Optional</Text>
                    </Text>
                    <Text style={font(12, muted)}>{note.length}/500</Text>
                  </View>
                  <Field
                    accessibilityLabel="Note"
                    value={note}
                    onChangeText={setNote}
                    placeholder="Anything to remember?"
                    multiline
                    maxLength={500}
                  />
                  <Text style={{ ...label, marginTop: 8 }}>
                    Shop photo <Text style={font(13, muted)}>· Optional</Text>
                  </Text>
                  {photo ? (
                    <View>
                      <Image
                        source={{ uri: photo }}
                        style={{ height: 140, borderRadius: 14 }}
                      />
                      <View style={{ position: "absolute", top: 8, right: 8 }}>
                        <Tool
                          name="Remove photo"
                          Icon={X}
                          onPress={() => setPhoto(null)}
                        />
                      </View>
                    </View>
                  ) : (
                    <View style={row}>
                      <View style={{ flex: 1 }}>
                        <Action
                          name="Camera"
                          Icon={Camera}
                          disabled={picking}
                          onPress={() => pick(true)}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Action
                          name="Gallery"
                          Icon={ImagePlus}
                          disabled={picking}
                          onPress={() => pick(false)}
                        />
                      </View>
                    </View>
                  )}
                </View>
              </ScrollView>
            ) : (
              <ScrollView
                key="list"
                contentContainerStyle={{ paddingBottom: 18 }}
              >
                {tools && (
                  <View style={{ padding: 14, gap: 8 }}>
                    <Text style={label}>Sync demo</Text>
                    <Action
                      name={fail ? "Restore sync" : "Simulate sync failure"}
                      Icon={RefreshCw}
                      onPress={() => {
                        reject.current = !reject.current;
                        setFail(reject.current);
                        show(false);
                        if (!reject.current) sync(true);
                      }}
                    />
                  </View>
                )}
                <View style={{ backgroundColor: paper, paddingTop: 12 }}>
                  <View style={{ paddingHorizontal: 22, gap: 3 }}>
                    <Text style={font(14, "#795d45", "Bold")}>
                      {new Date(day).toLocaleDateString("en-GB", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                      })}
                    </Text>
                    <Text style={heading}>Today’s visits</Text>
                  </View>
                  <View style={{ height: 145 }}>
                    <Street />
                  </View>
                </View>
                <View style={{ paddingHorizontal: 22 }}>
                  <View
                    style={{
                      ...split,
                      paddingVertical: 18,
                      borderBottomColor: line,
                      borderBottomWidth: 1,
                    }}
                  >
                    {[
                      ["Visited", today.length],
                      ["Synced", today.filter((v) => v.synced).length],
                      ["Pending", today.filter((v) => !v.synced).length],
                    ].map(([k, n], i) => (
                      <View
                        key={k}
                        style={{
                          flex: 1,
                          borderLeftWidth: i ? 1 : 0,
                          borderColor: line,
                          paddingLeft: i ? 18 : 0,
                        }}
                      >
                        <Reveal key={n}>
                          <Text
                            style={font(
                              26,
                              i === 2 && n ? accent : ink,
                              "Heavy",
                            )}
                          >
                            {n}
                          </Text>
                        </Reveal>
                        <Text style={font(13, muted)}>{k}</Text>
                      </View>
                    ))}
                  </View>
                  {(pending > 0 || fail) && (
                    <View style={{ gap: 8, marginTop: 12 }}>
                      <Text style={font(14, muted)}>
                        {fail ? "Demo failure enabled. " : ""}
                        {pending ? pending + " pending across all days. " : ""}
                        {!online ? "Sync resumes online." : ""}
                      </Text>
                      {online && pending > 0 && (
                        <Action
                          Icon={RefreshCw}
                          name="Retry pending visits"
                          onPress={() => sync(true)}
                        />
                      )}
                    </View>
                  )}
                  {today.length ? (
                    today.map((v) => (
                      <Entry key={v.id} {...{ v, active, open, online }} />
                    ))
                  ) : (
                    <View
                      style={{
                        alignItems: "center",
                        paddingVertical: 42,
                        gap: 8,
                      }}
                    >
                      <View
                        style={{
                          padding: 16,
                          backgroundColor: "#fff2e7",
                          borderRadius: 22,
                          marginBottom: 5,
                        }}
                      >
                        <Store size={30} color={accent} />
                      </View>
                      <Text style={font(20, ink, "Heavy")}>No visits yet</Text>
                      <Text
                        style={{
                          ...font(15, muted),
                          textAlign: "center",
                          lineHeight: 22,
                          maxWidth: 265,
                        }}
                      >
                        Log your first shop visit. It’ll stay on this device
                        even when you’re offline.
                      </Text>
                    </View>
                  )}
                </View>
              </ScrollView>
            )}
            <View
              style={{
                paddingHorizontal: 20,
                paddingVertical: 14,
                borderTopWidth: 1,
                borderColor: line,
              }}
            >
              {form ? (
                <Action
                  name={saving ? "Saving…" : "Save visit"}
                  primary
                  Icon={Check}
                  disabled={!shop.trim() || !outcome || saving || picking}
                  onPress={save}
                />
              ) : (
                <Action
                  name="Log visit"
                  primary
                  Icon={Plus}
                  onPress={() => {
                    show(false);
                    setForm(true);
                  }}
                />
              )}
            </View>
          </>
        )}
        <Modal
          visible={!!preview}
          transparent
          onRequestClose={() => open(null)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "#102121f5",
              justifyContent: "center",
            }}
          >
            {!!preview && (
              <Image
                source={{ uri: preview }}
                resizeMode="contain"
                style={{ height: "80%" }}
              />
            )}
            <View style={{ position: "absolute", right: 20, top: 48 }}>
              <Tool name="Close photo" Icon={X} onPress={() => open(null)} />
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
