// An original lion rampant, also used for the carved device on the north arm.
export function drawLion(g, a, b, w, col, detail) {
  g.save();
  g.translate(a, b);
  g.scale(w / 200, w / 200);
  g.fillStyle = g.strokeStyle = col;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  function paint(d) {
    g.fill(new Path2D(d));
  }
  function pen(d, v) {
    g.lineWidth = v;
    g.stroke(new Path2D(d));
  }
  pen(
    'M128 129 C175 151 189 123 176 107 C162 89 155 90 148 74 C137 47 176 27 180 56 C183 79 144 74 155 48 C160 33 185 29 180 11',
    7,
  );
  paint(
    'M180 4 Q178 21 158 21 Q172 23 167 36 Q196 21 180 4 M75 64 L78 52 L62 53 L72 46 L85 43 L75 34 L54 36 L54 21 L65 22 Q75 9 90 16 L101 8 L99 20 L117 20 L111 26 L127 35 L117 35 L131 53 L119 50 L133 70 L119 67 L128 86 L112 78 C102 113 147 100 149 135 L141 143 L155 159 L147 158 L160 178 L149 174 L156 192 L112 192 L119 185 L109 186 Q120 170 141 183 L128 157 Q101 155 109 134 Q87 145 86 169 L76 161 L56 168 L57 147 L43 153 L37 134 L21 126 L21 108 L31 112 L31 103 L45 117 L44 128 L64 145 L74 140 L87 110 L84 88 L72 98 L70 90 L41 97 L44 89 L26 96 L10 89 L18 83 L8 81 L16 75 L11 69 L23 68 L24 79 L56 76 L78 62 Z',
  );
  paint(
    'M81 64 L50 61 L55 56 L38 53 L41 47 L23 42 L15 35 L18 29 L9 24 L18 20 L12 14 L24 16 L30 8 L33 32 L58 40 L58 45 L84 47 Z',
  );
  g.strokeStyle = detail;
  pen(
    'M74 23 L81 22 M85 27 Q98 39 87 52 M101 35 Q111 46 101 61 M78 67 L90 56 M95 68 Q102 66 102 53 M91 102 L106 115 Q112 104 127 117 M110 125 Q114 143 131 146',
    2.4,
  );
  g.strokeStyle = col;
  pen('M76 39 Q55 47 46 39', 3);
  g.restore();
}
