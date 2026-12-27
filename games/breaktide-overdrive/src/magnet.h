// Methods of Game. Object meshes retain their original pivots until impact.
V ringCenter() const {
  static constexpr V marks[] = {{0, 6.35f, 11}, {0, 15.8f, -6}, {-17, 10, 26}, {19, 12, 26},
                                {0, 21.5f, 1},  {-26, 15, 17},  {23, 21, 26},  {0, 6.3f, 44}};
  V center = marks[rings % 8];
  if (rings > 0)
    center.y += sinf(elapsed * 1.21f) * min(2.4f, .45f + float(rings) * .12f);
  return center;
}
float ringRadius() const {
  return max(2.33f, 3.72f - .14f * rings);
}
V carrySpot() const {
  V p =
      eye + look() * 6.2f - side() * 3.32f + cross(side(), look()) * (.48f + .16f * sinf(elapsed * 2.28f));
  p.y = max(p.y, 1.96f);
  return p;
}
void lift() {
  if (magnet.live() || magnetLock > 0 || throws.size() >= 6)
    return;
  Ray ray = cast(eye, look(), 45.f, false);
  auto allowed = [](int k) { return k == VAN || k == FUEL || k == CRATE || k == LIGHT || k == PALM; };
  int j = (ray.prop >= 0 && allowed(island.props[ray.prop].type)) ? ray.prop : -1;
  if (j < 0 && ray.tower < 0) {
    float best = 0;
    for (int i = 0; i < (int)island.props.size(); i++) {
      const Prop &p = island.props[i];
      if (!p.live || !allowed(p.type))
        continue;
      V a = p.shape.p - eye;
      float dist = a.len(), align = dot(a.norm(), look());
      if (dist > 39 || align < .949f)
        continue;
      float rank = align - dist * .0014f;
      if (rank > best && cast(eye, a.norm(), dist + .5f, false).prop == i) {
        j = i;
        best = rank;
      }
    }
  }
  Load obj{};
  if (j >= 0) {
    Prop &q = island.props[j];
    obj.kind = q.type;
    obj.model = q.model;
    obj.pos = obj.pivot = q.shape.p;
    obj.radius = q.type == VAN ? 1.13f : q.type == CRATE ? 1.3f : .92f;
    obj.strength = q.type == FUEL ? 8.6f : q.type == VAN ? 6.64f : q.type == CRATE ? 5.85f : 4.23f;
    q.live = false;
    island.dirty = true;
  } else if (ray.tower >= 0 && ray.cell >= 0) {
    auto &t = island.towers[ray.tower];
    if (!t.has(ray.cell))
      return;
    obj.pos = obj.pivot = t.center(ray.cell);
    t.block(obj.model, ray.cell, false);
    V rail = {CELL + .12f, .17f, CELL + .12f};
    for (float i : {-1.f, 1.f})
      obj.model.put(obj.pivot + Y * (1.48f * i), rail, t.accent, TRIM);
    obj.radius = 1.38f;
    obj.strength = 5.43f;
    take(t, ray.cell);
    supports(t, eye);
    ember(obj.pos, t.color, 11, 8);
  } else if (mode == 4) {
    obj.kind = ARRAY;
    obj.pos = obj.pivot = eye + look() * 4.15f - Y * .22f;
    obj.model.put(obj.pivot, {1.68f, 1.68f, 1.68f}, 0x192832, TRIM + CHAMFER);
    for (int i : {-1, 1}) {
      obj.model.put(obj.pivot + Y * (i * .57f), {1.71f, .28f, 1.71f}, 0xffae2c, STRIPE);
      obj.model.put(obj.pivot + X * (i * .52f), {.08f, 1.75f, 1.75f}, 0x3ff5ff, LAMP);
      obj.model.put(obj.pivot + Z * (i * .85f), {1.04f, .26f, .053f}, 0xffffff, SIGN + 10);
    }
  } else {
    toast("Aim at a wall, car, fuel cell or container", 0xffda83, 2.1f);
    sound(S_BLIP, .64f);
    return;
  }
  magnet = std::move(obj);
  magnetLock = .095f;
  if (!toolUsed || save.tips)
    toast("Aim, then tap THROW or FIRE", 0x71fff0, 1.85f);
  sound(S_PULL, .88f);
}
void launch() {
  if (!magnet.live() || magnetLock > 0)
    return;
  V d = look();
  auto h = cast(eye, d, 90);
  V hit = h.point;
  if (mode == 4 && ringDelay <= 0) {
    V delta = ringCenter() - eye;
    if (dot(delta.norm(), d) > .979f && delta.len() > 2.f)
      hit = ringCenter();
  }
  Load obj = std::move(magnet);
  magnet = {};
  V start = eye + d * min(3.65f, max(.65f, h.dist * .46f));
  obj.releaseDelta = obj.pos - start;
  obj.pos = start;
  float len = (hit - start).len(), speed = 46.f;
  float t = min(1.6f, len / speed);
  obj.vel = (hit - start).norm() * speed + Y * (6.8f * t);
  if (len < .3f)
    obj.vel = d * speed;
  obj.age = 0;
  throws.push_back(std::move(obj));
  recoil = .84f;
  cool = .24f;
  magnetLock = .29f;
  toolUsed++;
  sound(S_LAUNCH, .87f);
  sound(S_JET, .52f);
}
void gravityTool(float dt) {
  if (magnet.live()) {
    magnet.age += dt;
    V to = carrySpot() - magnet.pos;
    magnet.vel += (to * 165.f - magnet.vel * 23.f) * dt;
    magnet.pos += magnet.vel * dt;
    magnet.turned = -yaw + .63f + .23f * sinf(elapsed * 1.75f);
    magnet.roll = .083f * sinf(elapsed * 2.74f) - .067f;
  }
  for (int j = int(throws.size()) - 1; j >= 0; j--) {
    Load &o = throws[j];
    o.age += dt;
    V prev = o.pos;
    float travel = o.vel.len() * dt;
    auto h = cast(prev, o.vel.norm(), travel + o.radius, false);
    o.pos += o.vel * dt;
    o.vel.y -= 13.6f * dt;
    o.roll += dt * 3.9f;
    o.turned += dt * 2.2f;
    if (mode == 4 && ringDelay <= 0) {
      V goal = ringCenter(), n = (eye - goal).norm();
      float a = dot(prev - goal, n), b = dot(o.pos - goal, n);
      if (a >= 0 && b <= 0 && (o.pos - goal).len() < ringRadius() + .24f) {
        rings++;
        ringDelay = .75f;
        points(3600 + rings * 500);
        sound(S_POINT);
        toast("THROUGH   /   " + std::to_string(rings), 0x8bfff6, 1.28f);
        for (int k = 0; k < 36; k++) {
          V v = randomDir();
          speck(goal + v * 2.87f, v * 12, rgb(k % 2 ? 0x66fffb : 0xe4ff65), .09f, .63f, 3);
        }
        shock(goal, 2.1f, PULSE);
        throws.erase(throws.begin() + j);
        continue;
      }
    }
    if (h.solid || o.age > 3.55f) {
      if (o.kind == FUEL)
        cargo++;
      if (h.solid) {
        blast(h.point, o.strength, ROCKET);
        ember(h.point, o.model.front().color, 20, 16);
        if (o.kind == VAN || o.kind == FUEL)
          events.push_back({h.point + o.vel.norm() * 2.2f, .18f, 4.7f, ROCKET});
      }
      throws.erase(throws.begin() + j);
    }
  }
}
void switchMagnet() {
  if (magnet.live())
    launch();
  else
    lift();
}
