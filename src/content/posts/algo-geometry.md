---
title: "算法模板 · 计算几何"
published: 2026-04-14
description: "包含基础运算、凸包、旋转卡壳、半平面交、最小圆覆盖等计算几何模板。"
category: 算法模板
series: "算法竞赛模板"
seriesOrder: 8
tags: [算法, C++, 计算几何]
slug: algo-geometry
---
> 包含基础运算、凸包、旋转卡壳、半平面交、最小圆覆盖等计算几何模板。🦞

<!-- more -->

## 基础结构

```cpp
const double EPS = 1e-9;
const double PI = acos(-1);

int sgn(double x) {
    if (fabs(x) < EPS) return 0;
    return x > 0 ? 1 : -1;
}

struct Point {
    double x, y;
    Point(double x = 0, double y = 0) : x(x), y(y) {}

    Point operator+(const Point& o) const { return Point(x + o.x, y + o.y); }
    Point operator-(const Point& o) const { return Point(x - o.x, y - o.y); }
    Point operator*(double k) const { return Point(x * k, y * k); }
    Point operator/(double k) const { return Point(x / k, y / k); }

    bool operator<(const Point& o) const {
        if (sgn(x - o.x) != 0) return sgn(x - o.x) < 0;
        return sgn(y - o.y) < 0;
    }
    bool operator==(const Point& o) const {
        return sgn(x - o.x) == 0 && sgn(y - o.y) == 0;
    }

    double dot(const Point& o) const { return x * o.x + y * o.y; }
    double cross(const Point& o) const { return x * o.y - y * o.x; }

    double norm() const { return sqrt(x * x + y * y); }
    double norm2() const { return x * x + y * y; }

    Point rotate(double angle) const {
        return Point(x * cos(angle) - y * sin(angle),
                     x * sin(angle) + y * cos(angle));
    }

    Point normalize() const { return *this / norm(); }

    double angle() const { return atan2(y, x); }
};

struct Line {
    Point p, v; // p是直线上一点，v是方向向量
    Line(Point p = {}, Point v = {}) : p(p), v(v) {}
    Point get_point(double t) const { return p + v * t; }
};

struct Segment {
    Point a, b;
    Segment(Point a = {}, Point b = {}) : a(a), b(b) {}
};
```

---

## 基础运算

### 点与线的关系

```cpp
// 点在直线上的投影
Point projection(Point p, Line l) {
    double t = l.v.dot(p - l.p) / l.v.norm2();
    return l.p + l.v * t;
}

// 点到直线的距离
double distance(Point p, Line l) {
    return fabs(l.v.cross(p - l.p) / l.v.norm());
}

// 点到线段的距离
double distance(Point p, Segment s) {
    Point q = projection(p, Line(s.a, s.b - s.a));
    if ((q - s.a).dot(q - s.b) <= 0) return (p - q).norm();
    return min((p - s.a).norm(), (p - s.b).norm());
}

// 点是否在直线同侧
bool same_side(Point p1, Point p2, Line l) {
    return sgn(l.v.cross(p1 - l.p)) == sgn(l.v.cross(p2 - l.p));
}
```

### 线与线的关系

```cpp
// 直线交点
Point line_intersection(Line l1, Line l2) {
    Point u = l1.p - l2.p;
    double t = l2.v.cross(u) / l1.v.cross(l2.v);
    return l1.p + l1.v * t;
}

// 判断线段是否相交 (严格)
bool segment_intersect(Point p1, Point p2, Point p3, Point p4) {
    return sgn((p2 - p1).cross(p3 - p1)) * sgn((p2 - p1).cross(p4 - p1)) < 0
        && sgn((p4 - p3).cross(p1 - p3)) * sgn((p4 - p3).cross(p2 - p3)) < 0;
}

// 判断点是否在线段上 (非严格)
bool on_segment(Point p, Segment s) {
    return sgn((s.b - s.a).cross(p - s.a)) == 0
        && sgn((p - s.a).dot(p - s.b)) <= 0;
}
```

---

## 凸包

### Andrew算法

```cpp
vector<Point> convex_hull(vector<Point> pts) {
    sort(pts.begin(), pts.end(), [](const Point& a, const Point& b) {
        if (sgn(a.x - b.x) != 0) return a.x < b.x;
        return a.y < b.y;
    });
    int n = pts.size(), k = 0;
    if (n <= 1) return pts;
    vector<Point> hull(2 * n);

    // 下凸壳
    for (int i = 0; i < n; i++) {
        while (k >= 2 && sgn((hull[k-1] - hull[k-2]).cross(pts[i] - hull[k-2])) <= 0) k--;
        hull[k++] = pts[i];
    }

    // 上凸壳
    for (int i = n - 2, t = k; i >= 0; i--) {
        while (k > t && sgn((hull[k-1] - hull[k-2]).cross(pts[i] - hull[k-2])) <= 0) k--;
        hull[k++] = pts[i];
    }

    hull.resize(k - 1);
    return hull;
}

// 凸包面积
double convex_area(const vector<Point>& hull) {
    double area = 0;
    int n = hull.size();
    for (int i = 0; i < n; i++)
        area += hull[i].cross(hull[(i + 1) % n]);
    return fabs(area) / 2;
}

// 凸包周长
double convex_perimeter(const vector<Point>& hull) {
    double peri = 0;
    int n = hull.size();
    for (int i = 0; i < n; i++)
        peri += (hull[(i + 1) % n] - hull[i]).norm();
    return peri;
}
```

### Graham扫描 (不常用，了解即可)

```cpp
vector<Point> graham_scan(vector<Point> pts) {
    Point p0 = *min_element(pts.begin(), pts.end(), [](const Point& a, const Point& b) {
        if (sgn(a.y - b.y) != 0) return a.y < b.y;
        return a.x < b.x;
    });

    sort(pts.begin(), pts.end(), [&](const Point& a, const Point& b) {
        Point pa = a - p0, pb = b - p0;
        double cr = pa.cross(pb);
        if (sgn(cr) != 0) return cr > 0;
        return pa.norm2() < pb.norm2();
    });

    vector<Point> st;
    for (auto& p : pts) {
        while (st.size() >= 2) {
            Point a = st.back() - st[st.size() - 2];
            Point b = p - st[st.size() - 2];
            if (sgn(a.cross(b)) <= 0) st.pop_back();
            else break;
        }
        st.push_back(p);
    }

    return st;
}
```

---

## 旋转卡壳

### 最小面积外接矩形

```cpp
double minimum_area_rectangle(const vector<Point>& hull, vector<Point>& rect) {
    int n = hull.size();
    if (n < 3) return 0;

    double best = 1e100;
    int j = 1;
    for (int i = 0; i < n; i++) {
        Point edge = hull[(i + 1) % n] - hull[i];
        while (fabs(edge.cross(hull[(j + 1) % n] - hull[i])) >
               fabs(edge.cross(hull[j] - hull[i])))
            j = (j + 1) % n;

        // 边edge和对边上的点j确定了矩形的一条边
        Point norm_edge = Point(-edge.y, edge.x).normalize();

        double area = fabs(edge.cross(hull[j] - hull[i]));
        if (area < best) {
            best = area;
            // 可记录4个顶点
        }
    }
    return best;
}
```

### 最远点对距离 (凸包直径)

```cpp
double convex_diameter(const vector<Point>& hull) {
    int n = hull.size();
    if (n == 2) return (hull[0] - hull[1]).norm();

    double maxd = 0;
    int j = 1;
    for (int i = 0; i < n; i++) {
        Point edge = hull[(i + 1) % n] - hull[i];
        while (sgn(edge.cross(hull[(j + 1) % n] - hull[j])) > 0)
            j = (j + 1) % n;
        maxd = max(maxd, (hull[i] - hull[j]).norm());
        maxd = max(maxd, (hull[(i + 1) % n] - hull[j]).norm());
    }
    return maxd;
}
```

---

## 半平面交

### 排序增量法

```cpp
struct HalfPlane {
    Point p, v; // 直线上的点和方向向量
    double angle;
    HalfPlane() {}
    HalfPlane(Point p, Point v) : p(p), v(v) {
        angle = atan2(v.y, v.x);
    }
    bool operator<(const HalfPlane& o) const {
        return angle < o.angle;
    }
};

Point line_intersection(HalfPlane h1, HalfPlane h2) {
    Point u = h2.p - h1.p;
    double t = h2.v.cross(u) / h1.v.cross(h2.v);
    return h1.p + h1.v * t;
}

bool outside(const HalfPlane& h, const Point& p) {
    return sgn(h.v.cross(p - h.p)) < 0;
}

vector<Point> halfplane_intersection(vector<HalfPlane> planes) {
    sort(planes.begin(), planes.end());

    deque<HalfPlane> dq;
    deque<Point> pts;
    for (int i = 0; i < planes.size(); i++) {
        if (i > 0 && sgn(planes[i].angle - planes[i-1].angle) == 0) continue;

        while (dq.size() > 1 && outside(planes[i], pts.back())) {
            dq.pop_back();
            pts.pop_back();
        }
        while (dq.size() > 1 && outside(planes[i], pts.front())) {
            dq.pop_front();
            pts.pop_front();
        }

        if (!dq.empty()) {
            Point p = line_intersection(dq.back(), planes[i]);
            pts.push_back(p);
        }
        dq.push_back(planes[i]);
    }

    while (dq.size() > 2 && outside(dq.front(), pts.back())) {
        dq.pop_back();
        pts.pop_back();
    }
    while (dq.size() > 2 && outside(dq.back(), pts.front())) {
        dq.pop_front();
        pts.pop_front();
    }

    if (dq.size() < 3) return {};

    pts.push_back(line_intersection(dq.back(), dq.front()));
    return pts;
}
```

---

## 最小圆覆盖

### 随机增量法

```cpp
struct Circle {
    Point c;
    double r;
    Circle() {}
    Circle(Point c, double r = 0) : c(c), r(r) {}
};

Circle minimum_enclosing_circle(vector<Point> pts) {
    random_shuffle(pts.begin(), pts.end());
    int n = pts.size();
    Circle c(pts[0], 0);

    for (int i = 1; i < n; i++) {
        if ((pts[i] - c.c).norm() > c.r + EPS) {
            c = Circle(pts[i], 0);
            for (int j = 0; j < i; j++) {
                if ((pts[j] - c.c).norm() > c.r + EPS) {
                    c = Circle((pts[i] + pts[j]) / 2, (pts[i] - pts[j]).norm() / 2);
                    for (int k = 0; k < j; k++) {
                        if ((pts[k] - c.c).norm() > c.r + EPS) {
                            // 三点确定圆
                            Point p1 = pts[i], p2 = pts[j], p3 = pts[k];
                            Point a = p2 - p1, b = p3 - p1;
                            double d = 2 * a.cross(b);
                            Point o = p1 + Point(a.y * b.norm2() - b.y * a.norm2(),
                                                   -a.x * b.norm2() + b.x * a.norm2()) / d;
                            c = Circle(o, (o - p1).norm());
                        }
                    }
                }
            }
        }
    }
    return c;
}
```

---

## KD-Tree (几何版本)

```cpp
// 见 数据结构 部分
// 用于最近邻查询、范围查询等
```

---

## 常用技巧

### 判断点是否在多边形内

```cpp
// 射线法
bool point_in_polygon(Point p, const vector<Point>& poly) {
    int n = poly.size();
    int cnt = 0;
    for (int i = 0; i < n; i++) {
        Point a = poly[i], b = poly[(i + 1) % n];
        if (on_segment(p, Segment(a, b))) return true; // 在边上
        // 下面的Ray需要特判水平边
        bool intersect = sgn((b - a).cross(p - a)) > 0;
        if (intersect && p.y >= min(a.y, b.y) && p.y < max(a.y, b.y))
            cnt++;
    }
    return cnt % 2 == 1;
}
```

### 皮克定理

```cpp
// 顶点为整点的多边形
// Area = I + B/2 - 1
// I: 内部格点数, B: 边界格点数
long long lattice_points_on_boundary(const vector<Point>& poly) {
    long long B = 0;
    int n = poly.size();
    for (int i = 0; i < n; i++) {
        Point a = poly[i], b = poly[(i + 1) % n];
        B += gcd((long long)abs(a.x - b.x), (long long)abs(a.y - b.y));
    }
    return B;
}
```

---

> 整理于 2026年4月
