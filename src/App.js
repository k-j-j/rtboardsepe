import { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
} from "firebase/auth";
import {
  ref,
  set,
  push,
  onValue,
  update,
  remove,
  get,
} from "firebase/database";
import { auth, db } from "./firebase";
import "./App.css";

const products = [
  { id: 1, name: "과일 생크림 케이크", price: 15000, img: "/simg/list1.jpg" },
  { id: 2, name: "블랙 사파이어 치즈 케이크", price: 10000, img: "/simg/list2.jpg" },
  { id: 3, name: "라즈베리 쇼콜라", price: 18000, img: "/simg/list3.jpg" },
  { id: 4, name: "고구마 카스텔라", price: 17000, img: "/simg/list4.jpg" },
  { id: 5, name: "딸기 초코 케이크", price: 16000, img: "/simg/list5.jpg" },
  { id: 6, name: "초코 생크림 케이크", price: 13000, img: "/simg/list6.jpg" },
  { id: 7, name: "바스크 치즈 케이크", price: 18000, img: "/simg/list7.jpg" },
  { id: 8, name: "과일 케이크", price: 12000, img: "/simg/list8.jpg" },
];

export default function App() {
  const [mode, setMode] = useState("login");
  const [page, setPage] = useState("cart");

  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [joinName, setJoinName] = useState("");
  const [cart, setCart] = useState([]);

  const [msg, setMsg] = useState("");

  const [boardList, setBoardList] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        const userRef = ref(db, "users2/" + currentUser.uid);
        const snapshot = await get(userRef);

        if (snapshot.exists()) {
          const data = snapshot.val();
          setUsername(data.username || data.name || data.email);
        } else {
          setUsername(currentUser.email);
        }

        loadCart(currentUser.uid);
        loadBoard();
      } else {
        setUsername("");
        setCart([]);
        setBoardList([]);
      }
    });

    return () => unsubscribe();
  }, []);

  const join = async (e) => {
    e.preventDefault();

    try {
      if (joinName.trim() === "") {
        alert("이름을 입력하세요.");
        return;
      }

      if (email.trim() === "") {
        alert("이메일을 입력하세요.");
        return;
      }

      if (password.trim() === "") {
        alert("비밀번호를 입력하세요.");
        return;
      }

      if (password.length < 6) {
        alert("비밀번호는 6자리 이상 입력하세요.");
        return;
      }

      const result = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      await set(ref(db, "users2/" + result.user.uid), {
        uid: result.user.uid,
        email: email.trim(),
        username: joinName.trim(),
        createdAt: Date.now(),
      });

      await signOut(auth);

      setEmail("");
      setPassword("");
      setJoinName("");
      setUsername("");
      setCart([]);

      setMsg("회원가입이 완료되었습니다. 로그인해주세요.");
      setMode("login");
    } catch (error) {
      if (error.code === "auth/invalid-email") {
        alert("이메일 형식이 올바르지 않습니다. 예: test@test.com");
      } else if (error.code === "auth/email-already-in-use") {
        alert("이미 가입된 이메일입니다.");
      } else if (error.code === "auth/weak-password") {
        alert("비밀번호는 6자리 이상 입력하세요.");
      } else {
        alert("회원가입 중 오류가 발생했습니다.");
      }
    }
  };

  const login = async (e) => {
    e.preventDefault();

    try {
      if (email.trim() === "") {
        alert("이메일을 입력하세요.");
        return;
      }

      if (password.trim() === "") {
        alert("비밀번호를 입력하세요.");
        return;
      }

      await signInWithEmailAndPassword(auth, email, password);

      setMsg("");
      setEmail("");
      setPassword("");
      setPage("cart");
    } catch (error) {
      if (error.code === "auth/invalid-email") {
        alert("이메일 형식이 올바르지 않습니다.");
      } else if (error.code === "auth/user-not-found") {
        alert("가입되지 않은 이메일입니다.");
      } else if (error.code === "auth/wrong-password") {
        alert("비밀번호가 틀렸습니다.");
      } else if (error.code === "auth/invalid-credential") {
        alert("이메일 또는 비밀번호가 올바르지 않습니다.");
      } else {
        alert("로그인 중 오류가 발생했습니다.");
      }
    }
  };

  const logout = async () => {
    await signOut(auth);

    setEmail("");
    setPassword("");
    setJoinName("");
    setUsername("");
    setCart([]);
    setBoardList([]);
    setMode("login");
    setPage("cart");

    alert("로그아웃");
  };

  const findPassword = async () => {
    if (email.trim() === "") {
      alert("이메일을 입력하세요.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email);
      alert("비밀번호 재설정 메일을 발송했습니다.\n이메일을 확인하세요.");
    } catch (error) {
      if (error.code === "auth/invalid-email") {
        alert("이메일 형식이 올바르지 않습니다.");
      } else if (error.code === "auth/user-not-found") {
        alert("가입되지 않은 이메일입니다.");
      } else {
        alert("비밀번호 재설정 실패");
      }
    }
  };

  const loadCart = (uid) => {
    const cartRef = ref(db, "carts/" + uid);

    onValue(cartRef, (snapshot) => {
      const data = snapshot.val();

      if (data) {
        const arr = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));

        setCart(arr);
      } else {
        setCart([]);
      }
    });
  };

  const addCart = async (product) => {
    if (!user) {
      alert("로그인 필요");
      setMode("login");
      return;
    }

    const cartRef = ref(db, "carts/" + user.uid);
    const snapshot = await get(cartRef);
    const data = snapshot.val();

    let foundKey = null;
    let foundItem = null;

    if (data) {
      Object.keys(data).forEach((key) => {
        if (data[key].productId === product.id) {
          foundKey = key;
          foundItem = data[key];
        }
      });
    }

    if (foundKey) {
      await update(ref(db, "carts/" + user.uid + "/" + foundKey), {
        qty: foundItem.qty + 1,
      });
    } else {
      const newCartRef = push(ref(db, "carts/" + user.uid));

      await set(newCartRef, {
        productId: product.id,
        name: product.name,
        price: product.price,
        img: product.img,
        qty: 1,
      });
    }
  };

  const plusQty = async (item) => {
    await update(ref(db, "carts/" + user.uid + "/" + item.id), {
      qty: item.qty + 1,
    });
  };

  const minusQty = async (item) => {
    if (item.qty > 1) {
      await update(ref(db, "carts/" + user.uid + "/" + item.id), {
        qty: item.qty - 1,
      });
    } else {
      await remove(ref(db, "carts/" + user.uid + "/" + item.id));
    }
  };

  const deleteCart = async (item) => {
    await remove(ref(db, "carts/" + user.uid + "/" + item.id));
  };

  const clearCart = async () => {
    if (!window.confirm("장바구니를 모두 비우시겠습니까?")) return;

    await remove(ref(db, "carts/" + user.uid));
  };

  const loadBoard = () => {
    const boardRef = ref(db, "boards001");

    onValue(boardRef, (snapshot) => {
      const data = snapshot.val();

      if (data) {
        const arr = Object.keys(data)
          .map((key) => ({
            id: key,
            ...data[key],
          }))
          .sort((a, b) => b.createdAt - a.createdAt);

        setBoardList(arr);
      } else {
        setBoardList([]);
      }
    });
  };

  const writeBoard = async () => {
    if (!user) {
      alert("로그인 후 이용하세요.");
      return;
    }

    if (title.trim() === "") {
      alert("제목 입력");
      return;
    }

    if (content.trim() === "") {
      alert("내용 입력");
      return;
    }

    if (editId) {
      await update(ref(db, "boards001/" + editId), {
        title,
        content,
      });

      setEditId(null);
      setTitle("");
      setContent("");
      return;
    }

    const newRef = push(ref(db, "boards001"));

    await set(newRef, {
      title,
      content,
      writer: username,
      uid: user.uid,
      createdAt: Date.now(),
    });

    setTitle("");
    setContent("");
  };

  const startEdit = (item) => {
    setEditId(item.id);
    setTitle(item.title);
    setContent(item.content);
  };

  const deleteBoard = async (id, uid) => {
    if (user.uid !== uid) {
      alert("본인 글만 삭제 가능합니다.");
      return;
    }

    if (!window.confirm("삭제하시겠습니까?")) return;

    await remove(ref(db, "boards001/" + id));
  };

  const total = cart.reduce((sum, item) => {
    return sum + item.price * item.qty;
  }, 0);

  if (!user) {
    return (
      <div className="auth-box">
        {mode === "login" ? (
          <>
            <h2>로그인</h2>

            {msg && <div className="success-msg">{msg}</div>}

            <form onSubmit={login}>
              <input
                placeholder="이메일"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <input
                type="password"
                placeholder="비밀번호"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <button>로그인</button>
            </form>

            <div className="auth-btn-group">
              <button type="button" onClick={findPassword}>
                비밀번호 찾기
              </button>

              <button type="button" onClick={() => setMode("join")}>
                회원가입
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>회원가입</h2>

            <form onSubmit={join}>
              <input
                placeholder="이름"
                value={joinName}
                onChange={(e) => setJoinName(e.target.value)}
              />

              <input
                placeholder="이메일"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <input
                type="password"
                placeholder="비밀번호"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <button>회원가입</button>
            </form>

            <button
              type="button"
              className="back-login-btn"
              onClick={() => setMode("login")}
            >
              로그인으로 이동
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="header">
        <h2>케이크 쇼핑몰</h2>

        <div className="top-menu">
          <button
            className={page === "cart" ? "active" : ""}
            onClick={() => setPage("cart")}
          >
            장바구니 페이지
          </button>

          <button
            className={page === "board" ? "active" : ""}
            onClick={() => setPage("board")}
          >
            게시판 페이지
          </button>

          <span>{username}님</span>

          <button onClick={logout}>로그아웃</button>
        </div>
      </div>

      {page === "cart" && (
        <>
          <div className="product-wrap">
            <div className="product-list">
              {products.map((product) => (
                <div className="product-card" key={product.id}>
                  <img src={product.img} alt={product.name} />

                  <div className="product-name">{product.name}</div>

                  <div className="product-price">
                    {product.price.toLocaleString()}원
                  </div>

                  <button
                    className="cart-btn"
                    onClick={() => addCart(product)}
                  >
                    🛒
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div id="cartBox">
            <h3>🛒 장바구니</h3>

            <button className="clear-btn" onClick={clearCart}>
              전체삭제
            </button>

            {cart.map((item) => (
              <div className="cart-item" key={item.id}>
                <b>{item.name}</b>

                <div>{item.price.toLocaleString()}원</div>

                <button onClick={() => minusQty(item)}>-</button>
                <span>{item.qty}</span>
                <button onClick={() => plusQty(item)}>+</button>
                <button onClick={() => deleteCart(item)}>삭제</button>
              </div>
            ))}

            <div className="total">총합 : {total.toLocaleString()}원</div>
          </div>
        </>
      )}

      {page === "board" && (
        <div className="board-wrap">
          <h2>게시판</h2>

          <div className="board-write">
            <input
              placeholder="제목"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <textarea
              placeholder="내용"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />

            <button onClick={writeBoard}>
              {editId ? "수정완료" : "글쓰기"}
            </button>
          </div>

          <div className="board-list">
            {boardList.map((item) => (
              <div className="board-item" key={item.id}>
                <h3>{item.title}</h3>

                <div className="writer">작성자 : {item.writer}</div>

                <p>{item.content}</p>

                <div className="date">
                  {new Date(item.createdAt).toLocaleString()}
                </div>

                {user.uid === item.uid && (
                  <>
                    <button onClick={() => startEdit(item)}>수정</button>
                    <button onClick={() => deleteBoard(item.id, item.uid)}>
                      삭제
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}