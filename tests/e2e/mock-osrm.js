// Minimal stand-in for the OSRM foot router: always answers with a 998.4 m / 719 s route.
require("http").createServer((req, res) => {
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ code: "Ok", routes: [{ distance: 998.4, duration: 718.9, weight: 718.9, legs: [] }], waypoints: [{}, {}] }));
}).listen(5055);
