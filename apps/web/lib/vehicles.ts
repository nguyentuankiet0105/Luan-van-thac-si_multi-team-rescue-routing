/** Hình phương tiện nhìn ngang, đầu quay sang phải. Dùng chung cho bản đồ (chuỗi HTML) và React. */
const wheel = (x: number, r = 4.2) => `<circle cx="${x}" cy="25" r="${r}" fill="#1b2126"/><circle cx="${x}" cy="25" r="${r * 0.42}" fill="#fff"/>`;

const SHAPES: Record<string, string> = {
  heavy: `<rect x="2" y="7" width="26" height="15" rx="1.5" fill="currentColor"/>
    <path d="M30 11h8.5l5.5 6.5V23H30z" fill="currentColor"/><path d="M33 13.5h4.4l3.2 4H33z" fill="#fff"/>
    <path d="M13 14.5h6M16 11.5v6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
    <rect x="2" y="21" width="42" height="2.4" fill="currentColor"/>${wheel(9)}${wheel(18.5)}${wheel(37)}`,
  pickup: `<path d="M3 15h15l4-6.5h9L36.5 15l6 1.5q1.5.5 1.5 2V23H3z" fill="currentColor"/>
    <path d="M21 14.8l2.6-4.2h2.9v4.2zM28.5 10.6h1.9l3.2 4.2h-5.1z" fill="#fff"/>${wheel(11.5)}${wheel(35)}`,
  motorbike: `<path d="M11 24l7-8h10l5-1.5L37 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M17 15.5h12l-2 6h-7z" fill="currentColor"/><path d="M32 15l-2.5-5.5h4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="23" cy="4.4" r="3" fill="currentColor"/><path d="M22 8l-2.5 7h5l6-4.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${wheel(11, 4.8)}${wheel(37, 4.8)}`,
  boat: `<path d="M3 17h40q-2 8.5-8 9.500H11Q5 25.500 3 17z" fill="currentColor"/><path d="M14 16V9.500h12l5 6.500z" fill="currentColor"/>
    <path d="M17 14.500v-2.700h3.500v2.700zM22.500 14.500v-2.700h2.700l2 2.700z" fill="#fff"/>
    <path d="M2 30q4-2.600 8 0t8 0 8 0 8 0 8 0" fill="none" stroke="currentColor" stroke-width="1.800" opacity=".55"/>`,
  // Xuồng nằm trên rơ moóc, xe bán tải kéo phía trước: dùng khi xuồng đi qua đường khô.
  towed: `<path d="M1 12h22q-1 6-5 6.500H7Q2.500 18 1 12z" fill="currentColor"/><path d="M8 11V7h6l3 4z" fill="currentColor"/>
    <path d="M3 21h23" stroke="currentColor" stroke-width="2" /><path d="M25 16h3l2.500-5h6l3 5 4 1q1 .4 1 1.500V23H25z" fill="currentColor"/><path d="M31 15.500l1.500-3h3l2 3z" fill="#fff"/>${wheel(11, 3.400)}${wheel(29.5, 3.400)}${wheel(39.5, 3.400)}`,
};

export const vehicleSvg = (vehicle: string) =>
  `<svg viewBox="0 0 46 32" aria-hidden="true">${SHAPES[vehicle] ?? SHAPES.pickup}</svg>`;
export const homeSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3L2.500 11.500H5V21h5.500v-6h3v6H19v-9.500h2.500z" fill="currentColor"/></svg>`;
