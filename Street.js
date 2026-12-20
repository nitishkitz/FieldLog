import React from "react";
import Svg, {
  Path,
  Rect,
  Circle,
  G,
  Defs,
  LinearGradient,
  Stop,
} from "react-native-svg";
const pine = "#143f3b",
  teal = "#307769",
  cream = "#ffefd3",
  red = "#df542b";
export function Mark() {
  return (
    <Svg width={30} height={30} viewBox="0 0 32 32">
      <Path
        fill={red}
        d="M2 5Q2 2 5 2H31L24 10H2ZM2 13H22L15 21H2ZM2 24H12L5 31H2Z"
      />
    </Svg>
  );
}
function Shop({ x, y, w, wall, awning }) {
  return (
    <G x={x} y={y}>
      <Rect width={w} height={85} fill={wall} />
      <Rect x={4} y={5} width={w - 8} height={12} fill={cream} />
      <Path
        d={`M9 11h${w - 18}`}
        stroke={awning}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Rect x={5} y={26} width={w - 10} height={36} fill={pine} />
      <Rect x={9} y={30} width={w * 0.42} height={25} fill={teal} />
      <Path
        d={`M10 47l14 -14M16 50l13 -13M${w - 12} 32v21`}
        stroke="#83afa0"
        strokeWidth={1.5}
      />
      {Array.from({ length: 9 }, (_, i) => (
        <Path
          key={i}
          d={`M${(w * i) / 9} 19h${w / 9 + 0.2}l-3 9q-4 6 -${w / 9 + 0.2} 0Z`}
          fill={i % 2 ? cream : awning}
        />
      ))}
    </G>
  );
}
export default function Street() {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 390 164"
      preserveAspectRatio="xMidYMax slice"
    >
      <Defs>
        <LinearGradient id="dawn" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#fff7e9" />
          <Stop offset="1" stopColor="#ffd19a" />
        </LinearGradient>
      </Defs>
      <Rect width="390" height="164" fill="url(#dawn)" />
      <Circle cx={292} cy={65} r={42} fill="#ffa64e" />
      <Path
        d="M188 51q4 -4 9 0q4 -7 10 -5M215 34q4 -3 7 1q4 -6 9 -5M176 28q3 -2 6 1q3 -5 7 -3"
        stroke={pine}
        strokeWidth={1.5}
        fill="none"
      />
      {[50, 25, 39, 56, 31, 45, 29, 54, 43, 62, 79, 50, 32, 72, 64, 87].map(
        (h, i) => (
          <G key={i} x={i * 26} y={145 - h}>
            <Rect width={27} height={h} fill={i % 2 ? "#e3b18a" : "#f1c096"} />
            <Rect x={5} y={-5} width={13} height={6} fill="#e3b18a" />
            <Path
              d="M5 9h4m5 0h4M5 18h4m5 0h4"
              stroke="#ffdaa5"
              strokeWidth="4"
            />
          </G>
        ),
      )}
      <Path
        d="M0 116Q35 97 84 108T175 115T270 97T390 86V164H0Z"
        fill="#81a58a"
      />
      <Path
        d="M0 80Q85 107 158 73Q288 109 390 33M158 73Q274 101 390 50"
        stroke="#795941"
        strokeWidth=".9"
        fill="none"
      />
      <Path d="M158 68v73M151 74h14" stroke="#654b39" strokeWidth={2} />
      <Shop x={-9} y={80} w={82} wall="#e98752" awning={red} />
      <Shop x={76} y={94} w={63} wall="#f3b45f" awning={teal} />
      <Shop x={245} y={87} w={67} wall="#fac46c" awning={red} />
      <Shop x={315} y={64} w={83} wall="#e98049" awning={pine} />
      {[20, 148, 228, 363].map((x, i) => (
        <G key={x} x={x} y={[72, 111, 103, 90][i]}>
          <Path d="M0 0v60" stroke={pine} strokeWidth="4" />
          <Circle cy={-6} r={16} fill={teal} />
          <Circle cx={-10} cy={6} r={14} fill={pine} />
          <Circle cx={9} cy={6} r={13} fill={teal} />
        </G>
      ))}
      <Path d="M0 141h133l42 -15h27l58 15h130v23H0Z" fill="#e6aa74" />
      <Path d="M0 152h116l64 -26h14l101 38H0Z" fill="#fff0cb" />
      <Path d="M178 135l-9 8m-8 7l-16 13" stroke="#dca777" strokeWidth={2} />
      <Path d="M0 141h115m161 0h114" stroke="#934d34" strokeWidth={3} />
    </Svg>
  );
}
