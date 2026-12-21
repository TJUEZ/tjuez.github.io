---
title: "算法模板 · 数学"
published: 2026-04-14
description: "包含数论、组合数学、矩阵运算、博弈论等数学模板。"
category: 算法模板
series: "算法竞赛模板"
seriesOrder: 6
tags: [算法, C++, 数学]
slug: algo-math
---
> 包含数论、组合数学、矩阵运算、博弈论等数学模板。🦞

<!-- more -->

## 快速幂

```cpp
long long qpow(long long a, long long b, long long mod) {
    long long res = 1;
    while (b) {
        if (b & 1) res = res * a % mod;
        a = a * a % mod;
        b >>= 1;
    }
    return res;
}

// 矩阵快速幂
struct Matrix {
    vector<vector<long long>> a;
    int n, m;
    Matrix(int n = 0, int m = 0, bool ident = false) : n(n), m(m) {
        a.assign(n, vector<long long>(m, 0));
        if (ident) for (int i = 0; i < n; i++) a[i][i] = 1;
    }
    Matrix operator*(const Matrix& o) const {
        Matrix res(n, o.m);
        for (int i = 0; i < n; i++)
            for (int k = 0; k < m; k++)
                if (a[i][k])
                    for (int j = 0; j < o.m; j++)
                        res.a[i][j] = (res.a[i][j] + a[i][k] * o.a[k][j]) % mod;
        return res;
    }
};

Matrix mat_pow(Matrix a, long long b) {
    Matrix res(a.n, a.m, true);
    while (b) {
        if (b & 1) res = res * a;
        a = a * a;
        b >>= 1;
    }
    return res;
}
```

---

## 欧几里得算法

```cpp
long long gcd(long long a, long long b) {
    return b ? gcd(b, a % b) : a;
}

long long lcm(long long a, long long b) {
    return a / gcd(a, b) * b;
}
```

### 扩展欧几里得

```cpp
// 求ax + by = gcd(a, b) 的解
long long exgcd(long long a, long long b, long long& x, long long& y) {
    if (b == 0) { x = 1; y = 0; return a; }
    long long x1, y1;
    long long g = exgcd(b, a % b, x1, y1);
    x = y1;
    y = x1 - a / b * y1;
    return g;
}

// 求解ax + by = c (ax ≡ c (mod b))
bool solve_linearCongruence(long long a, long long b, long long c, long long& x, long long& mod) {
    long long x0, y0;
    long long g = exgcd(a, b, x0, y0);
    if (c % g != 0) return false;
    x = x0 * (c / g) % (b / g);
    if (x < 0) x += b / g;
    mod = b / g;
    return true;
}
```

---

## 筛法

### 埃拉托斯特尼筛

```cpp
vector<int> primes;
vector<bool> is_composite;

void sieve(int n) {
    is_composite.assign(n + 1, false);
    for (int i = 2; i <= n; i++) {
        if (!is_composite[i]) primes.push_back(i);
        if ((long long)i * i <= n)
            for (int j = i * i; j <= n; j += i)
                is_composite[j] = true;
    }
}
```

### 线性筛 (欧拉筛)

```cpp
vector<int> primes;
vector<bool> is_composite;

void linear_sieve(int n) {
    is_composite.assign(n + 1, false);
    for (int i = 2; i <= n; i++) {
        if (!is_composite[i]) primes.push_back(i);
        for (int p : primes) {
            if (1LL * i * p > n) break;
            is_composite[i * p] = true;
            if (i % p == 0) break;
        }
    }
}
```

---

## 欧拉函数

### 单个欧拉函数

```cpp
int phi(int x) {
    int res = x;
    for (int i = 2; i * i <= x; i++) {
        if (x % i == 0) {
            while (x % i == 0) x /= i;
            res = res / i * (i - 1);
        }
    }
    if (x > 1) res = res / x * (x - 1);
    return res;
}
```

### 线性筛欧拉函数

```cpp
vector<int> phi_array(int n) {
    vector<int> phi(n + 1);
    vector<int> primes;
    vector<bool> is_composite(n + 1);
    phi[1] = 1;
    for (int i = 2; i <= n; i++) {
        if (!is_composite[i]) {
            primes.push_back(i);
            phi[i] = i - 1;
        }
        for (int p : primes) {
            if (1LL * i * p > n) break;
            is_composite[i * p] = true;
            if (i % p == 0) {
                phi[i * p] = phi[i] * p;
                break;
            } else {
                phi[i * p] = phi[i] * (p - 1);
            }
        }
    }
    return phi;
}
```

---

## 乘法逆元

```cpp
// 要求mod为质数，a的逆元为 a^(mod-2) % mod
long long inv(long long a, long long mod) {
    return qpow(a, mod - 2, mod);
}

// 线性求1~n的逆元
vector<long long> inv_array(int n, long long mod) {
    vector<long long> inv(n + 1);
    inv[1] = 1;
    for (int i = 2; i <= n; i++)
        inv[i] = (mod - mod / i) * inv[mod % i] % mod;
    return inv;
}

// 线性求1~n的阶乘逆元
vector<long long> inv_fac(int n, long long mod) {
    vector<long long> fac(n + 1), ifac(n + 1), inv(n + 1);
    fac[0] = 1;
    for (int i = 1; i <= n; i++) fac[i] = fac[i - 1] * i % mod;
    ifac[n] = inv(fac[n], mod);
    inv[1] = 1;
    for (int i = n; i > 0; i--) ifac[i - 1] = ifac[i] * i % mod;
    for (int i = 2; i <= n; i++) inv[i] = ifac[i] * fac[i - 1] % mod;
    return inv;
}
```

---

## 组合数

### 预处理阶乘

```cpp
const int MAXN = 1e6;
long long mod;

vector<long long> fac(MAXN + 1), ifac(MAXN + 1);

void init_fac(long long p) {
    mod = p;
    fac[0] = 1;
    for (int i = 1; i <= MAXN; i++) fac[i] = fac[i - 1] * i % mod;
    ifac[MAXN] = inv(fac[MAXN], mod);
    for (int i = MAXN; i > 0; i--) ifac[i - 1] = ifac[i] * i % mod;
}

long long C(int n, int k) {
    if (k < 0 || k > n) return 0;
    return fac[n] * ifac[k] % mod * ifac[n - k] % mod;
}
```

### Lucas定理

```cpp
long long lucas(long long n, long long k, long long p) {
    if (k == 0) return 1;
    return C(n % p, k % p, p) * lucas(n / p, k / p, p) % p;
}

// 配合fac使用
long long C(long long n, long long k) {
    if (k < 0 || k > n) return 0;
    return fac[n] * ifac[k] % mod * ifac[n - k] % mod;
}
```

---

## 中国剩余定理 (CRT)

```cpp
// 合并两个同余方程
// x ≡ a1 (mod m1)
// x ≡ a2 (mod m2)
pair<long long, long long> crt_merge(long long a1, long long m1, long long a2, long long m2) {
    long long g = gcd(m1, m2);
    if ((a2 - a1) % g != 0) return {-1, -1}; // 无解
    long long lcm = m1 / g * m2;
    long long x0, y0;
    exgcd(m1 / g, m2 / g, x0, y0);
    long long k = ((a2 - a1) / g * x0) % (m2 / g);
    if (k < 0) k += m2 / g;
    long long x = (a1 + m1 * k) % lcm;
    if (x < 0) x += lcm;
    return {x, lcm};
}

// 合并多个同余方程
long long crt(vector<long long> a, vector<long long> m) {
    long long x = 0, lcm = 1;
    for (int i = 0; i < a.size(); i++) {
        auto [nx, nlcm] = crt_merge(x, lcm, a[i], m[i]);
        if (nx == -1) return -1;
        x = nx;
        lcm = nlcm;
    }
    return x % lcm;
}
```

---

## 质数判定

### Miller-Rabin

```cpp
bool isPrime(long long n) {
    if (n < 2) return false;
    for (long long p : {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37}) {
        if (n % p == 0) return n == p;
    }
    long long d = n - 1, s = 0;
    while ((d & 1) == 0) { d >>= 1; s++; }

    auto mod_pow = [](long long a, long long d, long long mod) {
        long long r = 1;
        while (d) {
            if (d & 1) r = (__int128)r * a % mod;
            a = (__int128)a * a % mod;
            d >>= 1;
        }
        return r;
    };

    for (long long a : {2, 325, 9375, 28178, 450775, 9780504, 1795265022}) {
        if (a % n == 0) continue;
        long long x = mod_pow(a, d, n);
        if (x == 1 || x == n - 1) continue;
        bool composite = true;
        for (long long r = 1; r < s; r++) {
            x = (__int128)x * x % n;
            if (x == n - 1) { composite = false; break; }
        }
        if (composite) return false;
    }
    return true;
}
```

---

## 大整数运算

### 大整数加法

```cpp
string add(const string& a, const string& b) {
    int i = a.size() - 1, j = b.size() - 1, carry = 0;
    string res;
    while (i >= 0 || j >= 0 || carry) {
        int sum = carry;
        if (i >= 0) sum += a[i--] - '0';
        if (j >= 0) sum += b[j--] - '0';
        res.push_back(sum % 10 + '0');
        carry = sum / 10;
    }
    reverse(res.begin(), res.end());
    return res;
}
```

### 大整数乘法 (FFT优化)

```cpp
using cd = complex<double>;
const double PI = acos(-1);

void fft(vector<cd>& a, bool invert) {
    int n = a.size();
    for (int i = 1, j = 0; i < n; i++) {
        int bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) swap(a[i], a[j]);
    }
    for (int len = 2; len <= n; len <<= 1) {
        double ang = 2 * PI / len * (invert ? -1 : 1);
        cd wlen(cos(ang), sin(ang));
        for (int i = 0; i < n; i += len) {
            cd w(1);
            for (int j = 0; j < len / 2; j++) {
                cd u = a[i + j], v = a[i + j + len / 2] * w;
                a[i + j] = u + v;
                a[i + j + len / 2] = u - v;
                w *= wlen;
            }
        }
    }
    if (invert) {
        for (cd& x : a) x /= n;
    }
}

string multiply(const string& a, const string& b) {
    vector<cd> fa(max(a.size(), b.size()) * 2);
    for (int i = 0; i < a.size(); i++) fa[i] = a[a.size() - 1 - i] - '0';
    for (int i = 0; i < b.size(); i++) fa[i + a.size()] = b[b.size() - 1 - i] - '0';

    int n = 1;
    while (n < (int)fa.size()) n <<= 1;
    fa.resize(n);
    fft(fa, false);
    for (cd& x : fa) x *= x;
    fft(fa, true);

    vector<int> res(n);
    for (int i = 0; i < n; i++) res[i] = int(round(fa[i].real()));

    int carry = 0;
    for (int i = 0; i < n; i++) {
        res[i] += carry;
        carry = res[i] / 10;
        res[i] %= 10;
    }

    while (n > 1 && res[n - 1] == 0) n--;
    string s;
    for (int i = n - 1; i >= 0; i--) s.push_back(res[i] + '0');
    return s;
}
```

---

## 博弈论

### Nim游戏

```cpp
// 先手必胜 iff 所有堆石子数的异或和 != 0
int nim(vector<int>& piles) {
    int xorsum = 0;
    for (int p : piles) xorsum ^= p;
    return xorsum; // 非零先手胜，零先手败
}
```

### SG函数

```cpp
// SG定理：组合游戏的SG值为各子游戏SG值的异或和
int sg(int state) {
    if (memo[state] != -1) return memo[state];
    unordered_set<int> s;
    for (int next : get_next_states(state))
        s.insert(sg(next));
    int mex = 0;
    while (s.count(mex)) mex++;
    return memo[state] = mex;
}
```

### 威佐夫博奕

```cpp
// 两堆石子，先手必败局势 (ak, bk)：ak = k * (sqrt(5) + 1) / 2, bk = ak + k
bool is_losing_position(long long a, long long b) {
    if (a > b) swap(a, b);
    long long k = b - a;
    long long ak = floor(k * (sqrt(5.0) + 1) / 2);
    return a == ak;
}
```

---

> 整理于 2026年4月
