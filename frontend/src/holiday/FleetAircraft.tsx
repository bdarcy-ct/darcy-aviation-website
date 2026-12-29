// Use the same bundled photograph as the fleet listing, without mirroring the
// registration. All mask coordinates are in the original 1350 x 1800 photo.
const fleetPhoto = '/uploads/1790782591831-0e7024f1deb745478d895dd4b8967628.jpg';

export default function FleetAircraft() {
  return (
    <svg className="ny-aircraft" viewBox="0 930 1350 525" role="img" aria-label="Darcy Aviation’s Cessna 172N, N6475D">
      <defs>
        <clipPath id="skyhawk">
          {/* High wing, antennae, struts and tail */}
          <path d="M0 953 Q1 941 21 944 L497 975 515 963 521 976 670 986 653 954 655 955 673 986 728 991 Q744 991 748 994 L806 995 784 958 786 959 809 995 1350 1003 1350 1052 1325 1056 1310 1026 1134 1031 1121 1041 1115 1040 1058 1094 1049 1091 1100 1040 942 1044 926 1059 776 1091 642 1044 534 1036 521 1036 499 1036 435 1017 425 1025 390 1005 340 1019 15 995 Q0 992 0 980Z" />
          <path d="M409 1014 420 1009 768 1218 759 1232Z M499 1037 540 1038 Q550 1067 562 1066 L627 1078 625 1082 502 1081Z" />
          <path d="M501 1079 629 1079 613 1149 534 1150 515 1140 499 1140 489 1145 388 1140 330 1138 340 1121 502 1119Z" />
          {/* Cabin, cowling and stopped propeller */}
          <path d="M650 1035 739 1011 750 997 897 1000 953 1063 Q1031 1076 1058 1095 L1070 1108 1076 1117 1067 1132 1066 1165 Q1043 1227 989 1241 L951 1257 791 1250 786 1265 782 1248 Q715 1242 687 1223 L526 1150 519 1137 611 1127 Q620 1079 650 1035Z" />
          <path d="M875 998 Q855 1006 964 1094 L1014 1119 1015 1099 992 1082 Q889 996 875 998 M1057 1121 L1166 1211 Q1181 1237 1155 1226 L1036 1146Z" />
          {/* Main gear, nosewheel and chocks */}
          <path d="M678 1210 696 1225 598 1291 597 1285Z M548 1291 Q551 1256 573 1258 Q598 1253 598 1298 Q597 1336 572 1334 Q545 1337 548 1291 M925 1245 949 1245 970 1253 Q974 1305 944 1303 L929 1299 925 1272 912 1274Z" />
          <path d="M912 1263 927 1275 932 1298 942 1305 Q970 1318 963 1372 L972 1372 977 1385 958 1390 910 1377 904 1371 908 1362 915 1362 Q905 1336 919 1302 L904 1288 906 1284 919 1294Z" />
        </clipPath>
        <linearGradient id="ramp-light" x1="0" y1="0" x2="1" y2=".2">
          <stop stopColor="#a3b4ce" />
          <stop offset=".39" stopColor="#a8b5d1" />
          <stop offset=".68" stopColor="#ffdaab" />
          <stop offset=".85" stopColor="#ffc078" />
          <stop offset="1" stopColor="#bf7949" />
        </linearGradient>
        <linearGradient id="wing-shadow" x2="0" y2="1">
          <stop stopColor="#00081d" stopOpacity=".05" />
          <stop offset=".2" stopColor="#030b29" stopOpacity=".38" />
          <stop offset=".49" stopColor="#101330" stopOpacity=".04" />
          <stop offset=".76" stopColor="#010b24" stopOpacity=".57" />
          <stop offset="1" stopColor="#020611" stopOpacity=".25" />
        </linearGradient>
        <radialGradient id="tarmac-shadow">
          <stop stopColor="#00020b" />
          <stop offset="1" stopColor="#01030a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="starboard-light">
          <stop stopColor="white"/><stop offset=".12" stopColor="#c4ffde"/>
          <stop offset=".3" stopColor="#16ec8f" stopOpacity=".88"/><stop offset="1" stopColor="#00f285" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <g fill="url(#tarmac-shadow)">
        <ellipse cx="763" cy="1336" rx="485" ry="86" />
        <ellipse cx="575" cy="1332" rx="94" ry="12" />
        <ellipse cx="929" cy="1385" rx="127" ry="16" />
      </g>
      <g clipPath="url(#skyhawk)" style={{ isolation: 'isolate' }}>
        <image href={fleetPhoto} width="1350" height="1800" />
        <rect y="940" width="1350" height="449" fill="url(#ramp-light)" style={{ mixBlendMode: 'multiply' }} />
        <rect y="940" width="1350" height="449" fill="url(#wing-shadow)" />
      </g>
      <path stroke="#ffdea5" strokeWidth="2" opacity=".8" d="M860 997L1350 1003 M953 1063Q1031 1076 1058 1095" />
      <circle cx="12" cy="958" r="30" fill="url(#starboard-light)" />
      <path d="M-19 958L9 956 12 939 14 956 46 958 14 960 12 975 9 960Z" fill="#deffec" opacity=".85" />
    </svg>
  );
}
