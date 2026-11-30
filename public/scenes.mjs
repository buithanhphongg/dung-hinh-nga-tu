const WIDTH = 900;
const HEIGHT = 506;
const street = {
  ground: "#141c2d",
  road: "#353e50",
  edge: "#546276",
  rider: "#c9ef76",
  other: "#ffb776",
};

const sceneDescriptions = {
  garage: "Xe gắn máy đỗ trước khi khởi hành.",
  helmet: "Hai mũ bảo hiểm có quai cài.",
  school: "Xe đang đến gần khu vực cổng trường, có học sinh ở lối sang đường.",
  junction: "Em đi từ dưới lên. Ô tô màu cam đến từ bên phải, đi từ phải sang trái.",
  roundabout: "Em đang đến gần vòng xuyến có biển báo. Một ô tô đang đi trong vòng xuyến từ bên trái.",
  truck: "Xe gắn máy ở phía sau xe tải. Xe tải đang chuẩn bị rẽ phải.",
  crosswalk: "Một người đi bộ đang qua đường trên vạch kẻ. Xe của em đang đi đến.",
  signal: "Đèn hướng đi của em đang đỏ. Xe của em nằm trước vạch dừng.",
  phone: "Điện thoại có tin nhắn khi xe gắn máy đang di chuyển.",
  priority: "Em đi từ dưới lên. Ô tô màu cam đến từ bên phải, đi từ phải sang trái.",
};

const questionDescriptions = {
  size: "Sơ đồ xe chạy xăng, dung tích 50 cm³, tốc độ thiết kế 60 km/h.",
  "blind-junction": "Nhà ở góc đường che tầm nhìn. Em đi từ dưới lên và ô tô từ phải sang trái.",
  turn: "Xe của em tiến tới giao lộ và mũi tên chỉ ý định rẽ phải.",
  rain: "Mặt đường ướt trong mưa. Xe của em tiến tới giao lộ.",
  "truck-gap": "Xe của em ở sau một xe tải che tầm nhìn.",
  "truck-turn": "Có một khoảng hở giữa xe tải chuẩn bị rẽ phải và mép đường bên phải.",
  "no-pass": "Xe phía trước giảm tốc khi đến gần vạch qua đường có người đi bộ.",
  green: "Đèn hướng đi của em đang xanh. Một người đi bộ vẫn ở trong lòng đường.",
  "flashing-amber": "Đèn hướng đi của em đang vàng nhấp nháy tại giao lộ.",
  alcohol: "Một lon bia cạnh xe gắn máy.",
  call: "Xe gắn máy cạnh điện thoại có biểu tượng gọi.",
};

function rectangle(ctx, x, y, width, height, fill, radius = 0, stroke = null) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function circle(ctx, x, y, radius, fill, stroke = null) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function poly(ctx, points, fill, stroke = null, width = 1) {
  ctx.beginPath();
  for (const [index, [x, y]] of points.entries()) {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
}

function path(ctx, points, color, width = 2, dash = []) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash(dash);
  ctx.beginPath();
  for (const [index, [x, y]] of points.entries()) {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

function glyph(ctx, text, x, y, size, color, weight = 650) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Be Vietnam Pro", "Segoe UI", Arial, sans-serif`;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

function pill(ctx, text, x, y, color, size = 22) {
  ctx.font = `700 ${size}px "Be Vietnam Pro", "Segoe UI", Arial, sans-serif`;
  const width = ctx.measureText(text).width + 26;
  rectangle(ctx, x, y - 18, width, 36, "#171e2e", 12, "#5d6e82");
  glyph(ctx, text, x + 13, y + 1, size, color, 700);
  return width;
}

function arrow(ctx, x, y, angle, color, length = 86) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  path(ctx, [[0, 0], [length, 0]], color, 5, [11, 10]);
  poly(ctx, [[length + 6, 0], [length - 10, -9], [length - 10, 9]], color);
  ctx.restore();
}

function backdrop(ctx) {
  ctx.fillStyle = street.ground;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "#2e3b50";
  for (let r = 12; r < HEIGHT; r += 22) {
    for (let c = 12; c < WIDTH; c += 22) {
      ctx.fillRect(c, r, 1.3, 1.3);
    }
  }
}

function foliage(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  circle(ctx, 5, 7, 23, "#132936");
  circle(ctx, 0, 0, 21, "#255245");
  circle(ctx, -6, -5, 15, "#39735a");
  circle(ctx, 4, 4, 12, "#315f51");
  circle(ctx, -9, -10, 4, "#59a97f");
  ctx.restore();
}

function building(ctx, x, y, w, h, fill = "#374555") {
  rectangle(ctx, x + 5, y + 7, w, h, "#101926", 8);
  rectangle(ctx, x, y, w, h, fill, 8, "#566578");
  rectangle(ctx, x + 8, y + 8, w - 16, h - 16, "#313b4d", 5);
  path(ctx, [[x + 7, y + h / 2], [x + w - 7, y + h / 2]], "#627183", 1.5);
  for (let col = x + 20; col < x + w - 12; col += 23) {
    rectangle(ctx, col, y + h - 13, 12, 5, "#91aabc", 2);
  }
}

function vehicle(ctx, kind, x, y, angle, color, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  if (kind === "bike") {
    rectangle(ctx, -21, -12, 46, 28, "#202b39", 11);
    rectangle(ctx, -27, -4, 17, 8, "#121b29", 3);
    rectangle(ctx, 14, -4, 16, 8, "#121b29", 3);
    rectangle(ctx, -20, -9, 45, 18, color, 7);
    rectangle(ctx, -20, -5, 13, 10, "#70884c", 4);
    path(ctx, [[12, -14], [12, 14]], "#141f2c", 3);
    circle(ctx, 0, 0, 10, "#1c283a");
    circle(ctx, 1, -1, 6, "#e5f3bc");
    rectangle(ctx, 20, -5, 6, 10, "#fff9b7", 3);
  } else if (kind === "truck") {
    rectangle(ctx, -81, -33, 164, 72, "#192231", 10);
    rectangle(ctx, -79, -30, 112, 60, "#8cacf1", 7);
    rectangle(ctx, -70, -23, 89, 46, "#56699a", 4, "#a6baee");
    for (let x = -58; x < 17; x += 13) {
      path(ctx, [[x, -18], [x, 18]], "#7187bb", 1);
    }
    rectangle(ctx, 29, -27, 52, 54, "#9ab8fc", 9);
    rectangle(ctx, 58, -23, 11, 46, "#283549", 5);
    rectangle(ctx, 74, -19, 5, 10, "#f5f6cc", 2);
    rectangle(ctx, 74, 9, 5, 10, "#f5f6cc", 2);
    circle(ctx, 79, 24, 4, "#ffe28b");
  } else {
    rectangle(ctx, -45, -23, 92, 51, "#192231", 12);
    rectangle(ctx, -43, -22, 88, 44, color, 12);
    rectangle(ctx, -20, -17, 36, 34, "#cf8d5e", 8);
    rectangle(ctx, 11, -17, 15, 34, "#2a374d", 7);
    rectangle(ctx, -30, -15, 9, 30, "#3b4358", 4);
    rectangle(ctx, 34, -15, 7, 8, "#fff3cb", 3);
    rectangle(ctx, 34, 7, 7, 8, "#fff3cb", 3);
    rectangle(ctx, -42, -16, 5, 8, "#a74c50", 2);
    rectangle(ctx, -42, 8, 5, 8, "#a74c50", 2);
  }
  ctx.restore();
}

function walker(ctx, x, y, color = "#e6d5ff") {
  circle(ctx, x + 3, y + 4, 12, "#1e2638");
  path(ctx, [[x - 6, y + 13], [x - 2, y + 3], [x + 7, y + 11]], color, 4);
  circle(ctx, x, y, 7, color);
  circle(ctx, x, y - 2, 3.5, "#4b405b");
}

function junctionAsphalt(ctx) {
  const axisX = 451;
  const axisY = 247;
  const halfRoad = 91;
  ctx.fillStyle = street.edge;
  ctx.fillRect(axisX - halfRoad - 10, 0, halfRoad * 2 + 20, HEIGHT);
  ctx.fillRect(0, axisY - halfRoad - 10, WIDTH, halfRoad * 2 + 20);
  ctx.fillStyle = street.road;
  ctx.fillRect(axisX - halfRoad, 0, halfRoad * 2, HEIGHT);
  ctx.fillRect(0, axisY - halfRoad, WIDTH, halfRoad * 2);
  const branches = [
    [[0, axisY], [axisX - halfRoad - 4, axisY]],
    [[axisX + halfRoad + 4, axisY], [WIDTH, axisY]],
    [[axisX, 0], [axisX, axisY - halfRoad - 4]],
    [[axisX, axisY + halfRoad + 4], [axisX, HEIGHT]],
  ];
  for (const branch of branches) path(ctx, branch, "#8996a8", 2.9, [15, 13]);
  return { axisX, axisY, halfRoad };
}

function junctionDecor(ctx, priority, signal) {
  building(ctx, 45, 44, 177, 74);
  building(ctx, 80, 387, 225, 73, "#463e58");
  building(ctx, 714, 34, 132, 73, "#38475e");
  foliage(ctx, 272, 102, .8);
  foliage(ctx, 302, 413, .7);
  foliage(ctx, 612, 48, 1.1);
  if (!priority && !signal) foliage(ctx, 590, 408, 1.1);
  foliage(ctx, 841, 431, 1.15);
  foliage(ctx, 800, 403, .65);
}

function roadsideSign(ctx, x, y, kind, signalColor) {
  path(ctx, [[x, y], [x, y + 47]], "#a3b2c4", 5);
  if (kind === "priority") {
    poly(ctx, [[x, y - 29], [x + 29, y], [x, y + 29], [x - 29, y]], "#fffdf5", "#282c2b", 2);
    poly(ctx, [[x, y - 21], [x + 21, y], [x, y + 21], [x - 21, y]], "#ffcc38", "#262924", 1);
  } else if (kind === "equal") {
    poly(ctx, [[x, y - 28], [x + 29, y + 23], [x - 29, y + 23]], "#ffd04d", "#b73629", 6);
    path(ctx, [[x, y - 10], [x, y + 14]], "#222522", 5);
    path(ctx, [[x - 12, y + 2], [x + 12, y + 2]], "#222522", 5);
  } else if (kind === "stop") {
    const points = [[-9, -20], [9, -20], [20, -9], [20, 9], [9, 20], [-9, 20], [-20, 9], [-20, -9]];
    poly(ctx, points.map(([dx, dy]) => [x + dx, y + dy]), "#c93c57", "#fff4e8", 2.5);
    glyph(ctx, "STOP", x - 15, y, 11, "white", 800);
  } else if (kind === "signal") {
    rectangle(ctx, x - 15, y - 33, 30, 70, "#121a28", 8, "#70849a");
    circle(ctx, x, y - 18, 8, signalColor === "red" ? "#f56471" : "#52333e");
    circle(ctx, x, y + 2, 8, signalColor === "amber" ? "#ffcf66" : "#64553b");
    circle(ctx, x, y + 21, 8, signalColor === "green" ? "#83e3a1" : "#39534a");
  } else if (kind === "roundabout") {
    circle(ctx, x, y, 24, "#2466c9", "#c4ddf6");
    for (const start of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) {
      const end = start - 1.3;
      const radius = 12;
      ctx.beginPath();
      ctx.arc(x, y, radius, start, end, true);
      ctx.strokeStyle = "white";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.save();
      ctx.translate(x + Math.cos(end) * radius, y + Math.sin(end) * radius);
      ctx.rotate(end - Math.PI / 2);
      poly(ctx, [[4, 0], [-3, -4], [-3, 4]], "white");
      ctx.restore();
    }
  }
}

function drawJunction(ctx, mode, options, progress) {
  const { variant, questionId } = options;
  const priority = mode === "priority" && variant === "priority";
  const signal = mode === "signal";
  const turning = questionId === "turn";
  const rain = questionId === "rain";
  junctionDecor(ctx, priority, signal);
  const { axisX, axisY, halfRoad } = junctionAsphalt(ctx);

  const bikeX = axisX + halfRoad / 2;
  const bikeY = 448 - progress * (signal ? 30 : 41);
  const carX = 774 - progress * 50;
  const carY = axisY - halfRoad / 2;

  if (questionId === "blind-junction") {
    building(ctx, 557, 356, 112, 125, "#525169");
    pill(ctx, "Nhà góc đường", 683, 383, "#ebd8ff", 19);
    path(ctx, [[683, 383], [665, 383]], "#bda7d7", 1.6, [3, 5]);
  }
  if (rain) {
    for (let y = 36; y < HEIGHT; y += 47) {
      for (let x = 27 + (y % 33); x < WIDTH; x += 49) {
        path(ctx, [[x, y], [x - 3, y + 10]], "#8ac5e37f", 1.5);
      }
    }
  }
  if (priority) {
    roadsideSign(ctx, 578, 362, "priority");
    roadsideSign(ctx, 604, 116, "stop");
    path(ctx, [[577, 171], [577, 233]], "#f7f4ee", 6);
    pill(ctx, "Đường ưu tiên", 614, 422, street.rider, 21);
    pill(ctx, "Đường không ưu tiên", 640, 117, street.other, 20);
  }
  if (signal) {
    const color = questionId === "green" ? "green" : questionId === "flashing-amber" ? "amber" : "red";
    const labels = {
      red: ["Đèn đỏ", "#fda7ad"],
      green: ["Đèn xanh", "#9cf0b8"],
      amber: ["Đèn vàng nhấp nháy", "#ffda8b"],
    };
    const [label, tint] = labels[color];
    roadsideSign(ctx, 575, 352, "signal", color);
    path(ctx, [[axisX + 7, 361], [axisX + halfRoad - 3, 361]], "#f7f4ee", 6);
    pill(ctx, label, 613, 352, tint, 20);
    if (color === "green") {
      for (let x = 369; x < 539; x += 22) {
        rectangle(ctx, x, 326, 13, 21, "#e1e6ec", 1);
      }
      circle(ctx, 480, 331, 20, "#a178f34a", "#d2bcfb");
      walker(ctx, 480, 331);
    }
  }

  if (!signal && !turning && !rain) {
    arrow(ctx, carX - 55, carY, Math.PI, street.other, 69);
    vehicle(ctx, "car", carX, carY, Math.PI, street.other);
    pill(ctx, "Ô tô", 688, 296, street.other);
  }
  if (turning) {
    path(ctx, [[bikeX, bikeY - 36], [bikeX, 318], [bikeX + 11, 299], [bikeX + 32, 293]], street.rider, 5, [11, 10]);
    arrow(ctx, bikeX + 38, 293, 0, street.rider, 50);
  } else {
    arrow(ctx, bikeX, bikeY - 37, -Math.PI / 2, street.rider, signal ? 12 : 46);
  }
  vehicle(ctx, "bike", bikeX, bikeY, -Math.PI / 2, street.rider, 1.06);
  pill(ctx, "Xe của em", 202, 458, street.rider);
  path(ctx, [[329, 458], [380, 458], [bikeX - 27, bikeY + 10]], "#8bbf62", 1.6, [3, 6]);
}

function drawCircleJunction(ctx, progress) {
  building(ctx, 55, 32, 198, 70, "#3d475a");
  building(ctx, 695, 370, 155, 77);
  foliage(ctx, 233, 415, 1.1);
  foliage(ctx, 767, 84, .9);
  junctionAsphalt(ctx);
  circle(ctx, 451, 247, 150, street.road);
  for (let corner = 0; corner < 4; corner += 1) {
    const angle = corner * Math.PI / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.arc(451, 247, 149, angle - .13, angle + .13);
    ctx.lineWidth = 9;
    ctx.strokeStyle = street.edge;
    ctx.stroke();
  }
  circle(ctx, 451, 247, 76, "#718273", "#a2a49b");
  circle(ctx, 451, 247, 68, "#284d49");
  foliage(ctx, 456, 230, 1.2);
  foliage(ctx, 422, 269, .67);
  foliage(ctx, 479, 267, .73);
  roadsideSign(ctx, 572, 382, "roundabout");
  const theta = (142 - progress * 13) * Math.PI / 180;
  const x = 451 + Math.cos(theta) * 105;
  const y = 247 + Math.sin(theta) * 105;
  vehicle(ctx, "car", x, y, theta - Math.PI / 2, street.other, .82);
  arrow(ctx, x + 34, y + 37, Math.PI * .11, street.other, 42);
  const bikeY = 465 - progress * 30;
  vehicle(ctx, "bike", 497, bikeY, -Math.PI / 2, street.rider);
  arrow(ctx, 497, bikeY - 33, -Math.PI / 2, street.rider, 24);
  pill(ctx, "Biển vòng xuyến", 614, 389, "#b8d6ff");
  pill(ctx, "Xe của em", 197, 450, street.rider);
  path(ctx, [[325, 450], [380, 450], [470, bikeY]], "#8bbf62", 1.6, [3, 6]);
}

function horizontalAsphalt(ctx) {
  ctx.fillStyle = street.edge;
  ctx.fillRect(0, 149, WIDTH, 197);
  ctx.fillStyle = street.road;
  ctx.fillRect(0, 159, WIDTH, 177);
  path(ctx, [[0, 246], [484, 246]], "#8996a8", 2.9, [15, 13]);
  path(ctx, [[580, 246], [WIDTH, 246]], "#8996a8", 2.9, [15, 13]);
}

function drawCrossing(ctx, nearSchool, questionId, progress) {
  if (nearSchool) {
    building(ctx, 348, 38, 288, 89, "#354e5d");
    pill(ctx, "Cổng trường", 410, 93, "#cef0e9");
    foliage(ctx, 304, 100, .9);
    foliage(ctx, 671, 70, 1.05);
  } else {
    building(ctx, 74, 35, 205, 90);
    foliage(ctx, 350, 91, .84);
    foliage(ctx, 732, 67, 1.04);
  }
  building(ctx, 657, 384, 164, 75);
  foliage(ctx, 182, 400, 1.18);
  horizontalAsphalt(ctx);
  for (let row = 166; row < 333; row += 23) {
    rectangle(ctx, 495, row, 74, 12, "#e1e6ec", 1);
  }
  walker(ctx, 537, nearSchool ? 130 : 212);
  if (nearSchool) {
    walker(ctx, 476, 130, "#ffdaa2");
    walker(ctx, 448, 122, "#acd9ef");
    walker(ctx, 571, 124, "#d3e6a0");
    walker(ctx, 602, 127, "#f7bfcb");
  }
  if (questionId === "no-pass") {
    vehicle(ctx, "car", 426, 290, 0, street.other, .82);
    pill(ctx, "Xe phía trước", 621, 291, street.other, 19);
  }
  const bikeX = 235 + progress * 70;
  vehicle(ctx, "bike", bikeX, 291, 0, street.rider, 1.05);
  arrow(ctx, bikeX + 34, 291, 0, street.rider, questionId === "no-pass" ? 34 : 90);
  pill(ctx, "Xe của em", 216, 392, street.rider);
  path(ctx, [[277, 370], [bikeX - 1, 324]], "#8bbf62", 1.6, [3, 6]);
  if (!nearSchool) pill(ctx, "Vạch qua đường", 452, 96, "#e6d5ff");
}

function drawTruck(ctx, questionId) {
  const turning = questionId !== "truck-gap";
  building(ctx, 60, 35, 206, 91, "#3b4b5a");
  foliage(ctx, 312, 86, .9);
  foliage(ctx, 736, 105, 1.1);
  foliage(ctx, 817, 403, .85);
  horizontalAsphalt(ctx);
  if (turning) {
    ctx.fillStyle = street.edge;
    ctx.fillRect(623, 336, 124, HEIGHT - 336);
    ctx.fillStyle = street.road;
    ctx.fillRect(633, 336, 104, HEIGHT - 336);
    poly(ctx, [[380, 301], [608, 298], [659, 332], [378, 332]], "#a4526260", "#df8b8e", 2);
    path(ctx, [[578, 277], [611, 281], [642, 306], [648, 352]], "#f8b27c", 5, [10, 10]);
    arrow(ctx, 648, 360, Math.PI / 2, "#f8b27c", 42);
  }
  vehicle(ctx, "truck", 477, 274, 0, "#9ab8fc", 1);
  vehicle(ctx, "bike", 308, 292, 0, street.rider, 1.02);
  if (turning) {
    circle(ctx, 399, 301, 12, "#ffb77647");
    circle(ctx, 399, 301, 5, "#ffcf66");
    pill(ctx, "Xe tải · xi nhan phải", 381, 199, "#ffda8b", 20);
  } else {
    pill(ctx, "Xe tải", 381, 199, "#d2dfff");
  }
  pill(ctx, "Xe của em", 232, 412, street.rider);
  path(ctx, [[308, 393], [308, 317]], "#8bbf62", 1.6, [3, 6]);
}

function helmet(ctx, x, y, color, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.ellipse(0, 0, 58, 53, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(58, 7);
  ctx.quadraticCurveTo(45, 30, -25, 33);
  ctx.quadraticCurveTo(-57, 32, -58, 0);
  ctx.fillStyle = color;
  ctx.fill();
  rectangle(ctx, 8, -3, 52, 18, "#354563", 9);
  path(ctx, [[-29, 29], [-16, 58], [14, 57], [31, 23]], "#acabc3", 7);
  rectangle(ctx, -2, 49, 17, 15, "#252e46", 4, "#bbc3d5");
  path(ctx, [[-39, -9], [-36, -21], [-27, -33]], "#f7f4db", 4);
  ctx.restore();
}

function phone(ctx, x, y, call) {
  rectangle(ctx, x + 6, y + 7, 111, 186, "#101724", 17);
  rectangle(ctx, x, y, 111, 186, "#d6bff8", 17, "#ece4fe");
  rectangle(ctx, x + 7, y + 8, 97, 169, "#212b45", 12);
  rectangle(ctx, x + 41, y + 17, 29, 6, "#647397", 3);
  rectangle(ctx, x + 18, y + 54, 76, 47, "#b8a4ec", 8);
  if (call) {
    glyph(ctx, "GỌI", x + 35, y + 79, 21, "#4a3b69", 800);
  } else {
    path(ctx, [[x + 28, y + 71], [x + 82, y + 71]], "#4a3b69", 4);
    path(ctx, [[x + 28, y + 84], [x + 63, y + 84]], "#685684", 4);
    path(ctx, [[x - 13, y + 57], [x - 19, y + 67], [x - 19, y + 89], [x - 13, y + 101]], "#b8a4ec", 3);
    path(ctx, [[x + 125, y + 57], [x + 131, y + 67], [x + 131, y + 89], [x + 125, y + 101]], "#b8a4ec", 3);
  }
  path(ctx, [[x + 43, y + 165], [x + 69, y + 165]], "#959cbc", 3);
}

function drawObjects(ctx, scene, questionId) {
  rectangle(ctx, 112, 65, 662, 368, "#233347", 26, "#4c5c73");
  rectangle(ctx, 132, 85, 622, 328, "#2e3d55", 21);
  for (let y = 126; y < 403; y += 31) {
    path(ctx, [[161, y], [728, y]], "#3b4d66", 1);
  }
  path(ctx, [[225, 141], [184, 141], [184, 181]], "#8b9aaf", 3);
  path(ctx, [[665, 141], [705, 141], [705, 181]], "#8b9aaf", 3);
  path(ctx, [[225, 362], [184, 362], [184, 322]], "#8b9aaf", 3);
  path(ctx, [[665, 362], [705, 362], [705, 322]], "#8b9aaf", 3);
  if (scene === "helmet") {
    helmet(ctx, 332, 229, "#c4eb7c", 1.3);
    helmet(ctx, 548, 229, "#b8a8ee", 1.3);
    return;
  }
  if (scene === "phone") {
    vehicle(ctx, "bike", 347, 245, -Math.PI / 2, street.rider, 2.3);
    if (questionId === "alcohol") {
      rectangle(ctx, 510, 173, 100, 155, "#bda053", 12, "#dcc27e");
      rectangle(ctx, 510, 175, 100, 10, "#e5d8b6", 5);
      rectangle(ctx, 510, 317, 100, 10, "#e5d8b6", 5);
      circle(ctx, 560, 246, 35, "#604942");
      glyph(ctx, "BIA", 539, 246, 22, "#fff2d0", 800);
    } else {
      phone(ctx, 507, 154, questionId === "call");
    }
    return;
  }
  vehicle(ctx, "bike", 445, 238, -Math.PI / 6, street.rider, 3.45);
  if (questionId === "size") {
    pill(ctx, "50 cm³ · thiết kế 60 km/h", 252, 368, street.rider, 31);
  } else {
    pill(ctx, "Xe gắn máy", 360, 368, street.rider, 24);
  }
}

// A daylight street plan for the hands-on lesson. Both versions use exactly the same street.
function schoolCorner(ctx, x, y, width, height, roof, tile) {
  rectangle(ctx, x + 5, y + 6, width, height, "#cbc4b3", 2);
  rectangle(ctx, x, y, width, height, roof, 2, "#988d78");
  const middle = y + height / 2;
  path(ctx, [[x + 1, y + 1], [x + 14, middle], [x + 1, y + height - 1]], tile);
  path(ctx, [[x + width - 1, y + 1], [x + width - 14, middle], [x + width - 1, y + height - 1]], tile);
  path(ctx, [[x + 14, middle], [x + width - 14, middle]], tile, 2.5);
  for (let column = x + 20; column < x + width - 15; column += 9) {
    path(ctx, [[column, y + 3], [column, y + height - 3]], tile, .7);
  }
}

function streetTree(ctx, x, y, r) {
  circle(ctx, x + 4, y + 6, r, "#c4c4ad");
  circle(ctx, x, y, r, "#c7cda8", "#8e9d7d");
  circle(ctx, x - .25 * r, y - .26 * r, .69 * r, "#d4d8b6");
  path(ctx, [[x - r * .54, y + r * .33], [x - 1, y + 1], [x + r * .31, y - r * .5]], "#97a185", 1.4);
}

function practiceJunction(ctx, { variant, playback }, progress) {
  const priority = variant === "priority";
  const ink = "#204b5b";
  const clay = "#ac5034";
  ctx.fillStyle = "#d5d3c9";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (const [x, y] of [[-12, -12], [548, -12], [-12, 326], [548, 326]]) {
    rectangle(ctx, x, y, 366, 180, "#ebe6d7", 16, "#8d8e83");
    rectangle(ctx, x + 10, y + 10, 346, 160, "#e2dfcb", 9, "#c2bfa9");
  }
  schoolCorner(ctx, 36, 41, 203, 67, "#ccb2a1", "#a68c79");
  schoolCorner(ctx, 596, -14, 86, 78, "#c1c6ba", "#9aa79a");
  schoolCorner(ctx, 716, -12, 120, 88, "#c5bba5", "#a49a83");
  schoolCorner(ctx, 53, 411, 99, 77, "#c4c2aa", "#a09f8a");
  schoolCorner(ctx, 181, 416, 100, 66, "#c9af9b", "#a98b76");
  schoolCorner(ctx, 687, 407, 160, 67, "#c6c7ba", "#9da697");
  for (const [x, y, r] of [[39,128,14],[284,56,20],[313,85,16],[695,120,17],[846,111,20],[311,376,18],[40,370,17],[847,364,15]]) {
    streetTree(ctx, x, y, r);
  }
  glyph(ctx, "Cổng trường", 81, 134, 22, "#606354", 550);
  path(ctx, [[57, 155], [106, 155]], "#939781", 3);
  path(ctx, [[183, 155], [265, 155]], "#939781", 3);
  for (const ends of [[[0,247],[349,247]],[[553,247],[900,247]],[[451,0],[451,161]],[[451,334],[451,506]]]) {
    path(ctx, ends, "#faf7e9", 4, [23,16]);
  }
  roadsideSign(ctx, 581, 375, priority ? "priority" : "equal");
  if (priority) {
    roadsideSign(ctx, 597, 126, "stop");
    path(ctx, [[566, 172], [566, 241]], "#fffaf0", 7);
  }

  // The second vehicle only moves after the first has cleared the crossing.
  const sequence = (first) => Math.max(0, Math.min(1, (progress - (first ? 0 : .51)) / .49));
  const riderTravel = playback ? sequence(priority) : 0;
  const carTravel = playback ? sequence(!priority) : 0;
  const riderY = 411 - riderTravel * 340;
  const carX = 638 - carTravel * 477;
  if (!playback) {
    arrow(ctx, 495, 366, -Math.PI / 2, ink, 66);
    arrow(ctx, 573, 206, Math.PI, clay, 61);
  }
  vehicle(ctx, "bike", 495, riderY, -Math.PI / 2, ink, 1.28);
  vehicle(ctx, "car", carX, 206, Math.PI, clay, 1.12);
  ctx.fillStyle = ink;
  rectangle(ctx, 365, riderY - 19, 102, 38, "#faf8ed", 5, "#a6ada4");
  glyph(ctx, "Xe em", 380, riderY, 23, ink, 700);
}

function paint(ctx, scene, options, progress) {
  if (options.practice) {
    practiceJunction(ctx, options, progress);
    return;
  }
  backdrop(ctx);
  if (scene === "priority" || scene === "junction" || scene === "signal") {
    drawJunction(ctx, scene, options, progress);
  } else if (scene === "roundabout") {
    drawCircleJunction(ctx, progress);
  } else if (scene === "school" || scene === "crosswalk") {
    drawCrossing(ctx, scene === "school", options.questionId, progress);
  } else if (scene === "truck") {
    drawTruck(ctx, options.questionId);
  } else {
    drawObjects(ctx, scene, options.questionId);
  }
}

/** Render a short, safe approach to a scenario. Remounting lets callers switch its variant. */
export function mountScene(element, scene, options = {}) {
  const kind = Object.hasOwn(sceneDescriptions, scene) ? scene : "junction";
  const picture = document.createElement("canvas");
  picture.width = WIDTH;
  picture.height = HEIGHT;
  picture.style.cssText = "display:block;width:100%;height:auto;aspect-ratio:900 / 506;";
  picture.setAttribute("role", "img");
  let description = Object.hasOwn(questionDescriptions, options.questionId)
    ? questionDescriptions[options.questionId]
    : sceneDescriptions[kind];
  if (options.practice) {
    description = "Em lái xe từ dưới lên. Ô tô đi từ phải sang trái. Ngã tư không có đèn, người điều khiển giao thông hay báo hiệu vòng xuyến. ";
    description += options.variant === "priority"
      ? "Bên phải đường em có biển hình thoi vàng viền trắng. Phía ô tô có biển STOP."
      : "Bên phải đường em có biển tam giác viền đỏ, nền vàng và dấu cộng đen có hai nét bằng nhau.";
  } else if (kind === "priority") {
    description += options.variant === "priority"
      ? " Đường của em có biển đường ưu tiên. Phía ô tô có biển STOP."
      : " Hai đường ngang nhau về ưu tiên. Không có đèn, người điều khiển giao thông hoặc biển vòng xuyến.";
  }
  if (options.playback) {
    description += options.variant === "priority"
      ? " Ô tô dừng. Em quan sát và đi qua trước, sau đó ô tô mới đi."
      : " Xe em chờ. Ô tô đi qua trước, sau đó em mới đi.";
  }
  picture.setAttribute("aria-label", description);
  picture.textContent = description;
  element.replaceChildren(picture);

  const ctx = picture.getContext("2d");
  if (!ctx) {
    const fallback = document.createElement("p");
    fallback.textContent = description;
    element.replaceChildren(fallback);
    return;
  }
  const moving = ["priority", "junction", "signal", "roundabout", "school", "crosswalk"].includes(kind);
  const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const animate = moving && !reduced && options.animate !== false && typeof requestAnimationFrame === "function";
  paint(ctx, kind, options, animate ? 0 : 1);
  if (animate) {
    let start;
    function approach(now) {
      if (picture.parentNode !== element) return;
      start ??= now;
      const progress = Math.min(1, (now - start) / (options.playback ? 3100 : 620));
      paint(ctx, kind, options, options.playback ? progress : 1 - (1 - progress) ** 3);
      if (progress < 1) requestAnimationFrame(approach);
    }
    requestAnimationFrame(approach);
  }
  return picture;
}
