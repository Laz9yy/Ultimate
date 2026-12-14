# 线上点餐系统（校园点餐）

一个面向课程大作业的线上点餐系统 Demo。买家可以浏览店铺、选择自提或外卖下单并用模拟钱包支付；商家可以开店、上传菜品、上下架菜品、查看本店订单并收款；骑手可以在订单大厅抢单或接收管理员派单，按楼号顺序配送并赚取酬劳；管理员负责把待配送订单派给骑手。前后端同源部署，前端为纯 HTML/CSS/JS 静态页，由后端统一托管。

## 技术栈

| 技术 | 版本 / 用途 |
| --- | --- |
| Java | 17 |
| Spring Boot | 4.0.8 |
| Spring Web MVC | REST 接口、拦截器、静态资源托管 |
| MyBatis | 4.0.1 Starter |
| MySQL | 8.x |
| JWT | jjwt 0.9.1 |
| PageHelper | 1.4.7 分页插件 |
| 阿里云 OSS SDK | 3.18.4 图片上传 |
| Lombok | 简化实体类 |
| Maven | 构建与依赖管理 |

## 项目结构

```text
Demo/
├─ pom.xml
├─ README.md
├─ docs/                       开发记录（最新进度以此为准）
├─ ui/                         前端静态页
│  ├─ index.html
│  ├─ css/style.css
│  └─ js/api.js / app.js
└─ src/main/
   ├─ java/com/test/demo/
   │  ├─ config/              拦截器、静态资源配置
   │  ├─ controller/          控制器
   │  ├─ interceptor/         JWT 登录校验拦截器
   │  ├─ mapper/              MyBatis Mapper 接口
   │  ├─ pojo/                实体与 Result、PageBean
   │  ├─ service/             业务接口与实现
   │  └─ utils/               JWT、阿里云 OSS 工具
   └─ resources/
      ├─ application.yml
      └─ com/test/demo/mapper/  MyBatis XML
```

## 系统角色

| role_id | 角色 | 说明 |
| --- | --- | --- |
| 1 | 买家 | 下单、支付、确认取餐 |
| 2 | 商家 | 开店、管理菜品、查看订单与收款 |
| 3 | 骑手 | 抢单 / 接派单、配送、获得每单酬劳 |

三种角色共用 `user` 表，通过 `role_id` 区分。登录成功后后端下发 JWT，并把 `token`、`roleId`、`userId` 一起返回给前端，前端据此跳转到对应角色页面。骑手可以在注册页注册骑手账号。

> 食堂负责人（管理员模式）**不是** `user` 表里的账号，也**不占用** `role_id`，见下一节。

## 管理员模式（食堂负责人）

食堂负责人通过一个预设的固定凭据登录，进入独立于三种角色的“发单”模式，用来把订单发给骑手。

| 项 | 说明 |
| --- | --- |
| 固定凭据 | 配置项 `admin-mode.username` / `admin-mode.password`，默认 `canteen` / `canteen@2026`，可用环境变量 `ADMIN_MODE_USERNAME`、`ADMIN_MODE_PASSWORD` 覆盖 |
| 账号存储 | 只存在于配置文件，**不写入 `user` 表、不新增 `role_id`** |
| 登录接口 | `POST /admin/login`，body `{username, password}`，成功返回 `{adminToken, username, expireAt}` |
| 会话令牌 | 48 位随机不透明令牌，只存在服务端内存；默认 120 分钟过期，每次请求滑动续期，退出即吊销 |
| 请求头 | `adminToken`（与普通用户的 `token` 完全分开） |
| 前端入口 | 登录页底部「食堂负责人入口 ›」→ `#/admin-login` |
| 前端存储 | `sessionStorage` 的 `dlc_admin_session`，关标签页即失效，不读写普通用户的 `localStorage` 登录态 |

**权限隔离**：`/admin/**` 由独立的 `AdminModeInterceptor` 校验 `adminToken`，JWT 拦截器整体排除该路径。因此买家/商家/骑手的 JWT 进不了管理端，`adminToken` 也换不到 `/rider/**` 或 `/orderPreview/**` 的访问权。登录失败同一 IP 连续 5 次会锁定 10 分钟。

**发单流程**：看板列出仍未被接走的外卖订单 → 点「订单内容」核对菜品 → 选择骑手（显示该骑手当前负载，满 6 单不可选）→ 弹出确认框核对「订单内容 + 送达地址 + 金额 + 骑手」→ 确认发单。发单复用骑手端的接单校验（6 单上限、订单状态、是否已被接走），成功后订单立刻出现在该骑手的「我的配送」里。

**状态反馈**（`dispatch_record` 表，发单记录页 `#/admin-records` 展示）：

| 状态 | 触发 | 说明 |
| --- | --- | --- |
| 0 发送失败 | 发单校验不通过 | 失败也留痕并记录原因，如「该订单已经有骑手承接」「同时最多承接 6 单」 |
| 1 已发送 | 管理员确认发单成功 | 等待骑手开始配送 |
| 2 骑手已接收 | 骑手点击「开始配送」 | 记录 `accepted_at` |
| 3 已完成 | 骑手确认送达 | 记录 `delivered_at` |

## 核心业务流程

```text
买家：注册/登录 -> 浏览店铺 -> 选菜加购物车 -> 结算（选自提或外卖）-> 钱包支付
      自提：商家出餐后到店取餐 -> 确认取餐完成
      外卖：支付后订单进入订单大厅 -> 骑手接单配送 -> 骑手确认送达后自动完成

商家：注册/登录 -> 完善店铺信息 -> 上传菜品、上下架 -> 查看本店订单（含配送方式与地址）-> 出餐

骑手：注册/登录 -> 订单大厅抢单 或 接收食堂负责人发单 -> 开始配送 -> 送达（每单 +2.5 元）

食堂负责人：固定凭据登录管理模式 -> 查看待派单订单和骑手负载 -> 核对订单内容 -> 发单给指定骑手 -> 在发送记录里跟踪状态
```

一次购物车只能属于一家店铺。下单时前端提交菜品清单、总价、配送方式和收货地址：

- **到店自提**：不需要地址，`delivery_type = 0`，不收配送费；
- **外卖配送**：地址必填（≤255 字），`delivery_type = 1`，买家额外支付 **2.5 元配送费**，后端从地址里解析楼号 `building_no` 用于路线排序。

订单状态流转：

```text
1 待支付 -> 2 已支付 -> 3 已出餐（商家点击出餐） -> 4 已完成
```

自提订单在状态 2 或 3 后由买家「确认取餐」完成；外卖订单在骑手「确认送达」时完成。

### 骑手规则

- **两种接单方式**：食堂负责人在管理模式发单（`dispatch_type = 1`），或骑手在订单大厅自主抢单（`dispatch_type = 2`）。
- **订单大厅**：买家支付成功后，外卖订单自动出现在大厅（`rider_id` 为空即未被接走），先接先得。
- **最多同时 6 单**：在途（已接单 + 配送中）达到 6 单后不能再接，服务端用带条件的 UPDATE 抢占，避免两个骑手同时抢到同一单。
- **路线规划**：在途订单按 `building_no` 从小到大排序，楼号解析不出来（如只有文字地址）的排在最后。
- **酬劳结算**：骑手确认送达时，订单状态置为已完成，骑手钱包 +2.5 元；商家拿到「商品金额 + 配送费 − 2.5 元」，即配送费抵扣了骑手酬劳。

## 数据模型

数据库名：`BigWorkDemoTest`。

| 表 | 作用 | 主要字段 |
| --- | --- | --- |
| user | 三种角色共用账号（食堂负责人不在其中） | id、username、password、image、role_id、wallet、created_at、updated_at |
| role | 角色枚举 | role_id、role_name（buyer / merchant / rider） |
| dish | 菜品 | dish_id、dish_name、tags、merchant_id、price、image、status、stock、version、updated_at、renew_at |
| dish_order | 订单主表 | order_id、user_id、merchant_id、sum_price、status、remark、address、delivery_type、delivery_fee、building_no、pickup_time、pickup_code、rider_id、rider_status、dispatch_type、accepted_at、delivered_at、created_at、finish_at |
| favorite | 买家菜品收藏 | id、user_id、dish_id、merchant_id、created_at |
| review | 订单评价（一单一评，商家可回复） | id、order_id、user_id、merchant_id、rating、content、reply、reply_at、created_at |
| dispatch_record | 食堂负责人发单记录 | id、order_id、rider_id、rider_name、admin_name、status、reason、order_content、address、sum_price、created_at、accepted_at、delivered_at |
| merchant_expand | 商家扩展信息 | merchant_id、merchant_name、merchant_role、position、background_image、order_sum、phone_number |
| order_preview | 订单菜品明细 | order_id、user_id、merchant_id、dish_id、dish_name、dish_num、dish_sum_price、dish_image |
| merchant_role | 商家品类枚举 | id、role_name |
| order_status | 订单状态枚举 | status_id、status |

完整建表语句见 `docs/后端开发记录/大作业的后端练习.md`。

### 商家品类枚举

| id | 品类 | id | 品类 |
| --- | --- | --- | --- |
| 1 | 综合 | 7 | 粥粉面点 |
| 2 | 面食 | 8 | 水果捞甜品 |
| 3 | 快餐 | 9 | 麻辣烫冒菜 |
| 4 | 炸鸡汉堡 | 10 | 轻食沙拉 |
| 5 | 奶茶饮品 | 11 | 卤味熟食 |
| 6 | 烧烤炸串 | 12 | 饺子馄饨 |

## 统一响应与分页

所有接口返回统一结构：

```json
{ "code": "200", "message": "success", "data": {} }
```

分页接口的 `data` 为：

```json
{ "total": 100, "rows": [] }
```

鉴权说明：普通接口通过请求头 `token` 传递 JWT，不是常见的 `Authorization: Bearer`。没有令牌或令牌无效时，拦截器返回 HTTP 401 与 `{"code":"401","message":"NOT_LOGIN"}`；角色不符时返回 HTTP 403 与 `{"code":"403"}`。拦截器放行的路径为 `/login`、`/register/**`、`/ui/**`、`/error`、`/favicon.ico`。`/rider/**` 只允许骑手（roleId=3）。

管理员模式是另一套：`/admin/**` 不校验 JWT，而是由 `AdminModeInterceptor` 校验请求头 `adminToken`（`/admin/login` 除外），未登录或会话过期同样返回 401。

## 接口一览

### 认证与用户

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/login` | 登录，返回 `{token, roleId, userId}` |
| POST | `/register` | 注册买家或商家账号，余额初始化为 0 |
| POST | `/register/insertMerchantExpand` | 商家注册后完善店铺信息 |
| POST | `/register/upload` | 注册阶段上传图片，返回图片 URL（无需登录） |
| POST | `/upload` | 登录后上传图片，返回图片 URL |
| GET | `/userInfo?userId=` | 查询用户信息（用户名、头像等） |
| GET | `/walletCheck?userId=` | 查询余额 |
| GET | `/walletAdd?userId=&walletAdd=` | 充值 |
| POST | `/userChange` | 修改昵称 / 头像 / 密码，body 传 `{id, name?, password?, image?}`（`username` 不可修改） |

### 买家端

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/mainUserPage?page=&rows=&merchantRole=&merchantName=` | 分页浏览店铺，可按品类 / 店名筛选 |
| GET | `/mainMerchantPage?merchantId=&page=&rows=` | 查看某店铺已上架菜品 |
| POST | `/orderPreview/add` | 提交购物车生成订单，返回 `orderId`；body 传 `deliveryType`（0 自提 / 1 外卖）、`address`（外卖必填，≤255 字）、`remark`（选填，≤100 字） |
| GET | `/orderPreview/orderInfo?orderId=` | 查询订单主体：金额、状态、备注、配送方式、地址、骑手状态 |
| GET | `/orderPreview/payOrder?orderId=&userId=` | 钱包支付 |
| GET | `/orderPreview/check?orderId=` | 查询订单状态码 |
| GET | `/orderPreview/delete?orderId=` | 删除超时未支付订单 |
| GET | `/orderPreview?userId=&merchantName=&page=&rows=` | 分页查看自己的订单，可按商家名筛选 |
| GET | `/orderPreview/{orderId}` | 查看订单菜品明细 |
| GET | `/orderPreview/finishOrder?orderId=` | 自提订单确认取餐完成，金额结算给商家（外卖订单由骑手送达完成） |
| GET | `/favorite/ids?userId=` | 当前买家收藏的菜品 id 列表 |
| GET | `/favorite/list?userId=` | 我的收藏菜品列表（含店铺名） |
| POST | `/favorite/toggle?userId=&dishId=&merchantId=` | 收藏 / 取消收藏，返回最新状态 |
| GET | `/mainUserPage/searchDishes?keyword=&page=&rows=` | 菜品搜索：菜名 + 标签，支持“减脂/清淡/早餐”等同义词映射 |
| GET | `/mainUserPage/hotDishes?limit=` | 热销菜品榜（按销量） |
| POST | `/review/add?orderId=&userId=&rating=&content=` | 订单完成后评价（1-5 星，一单一评） |
| GET | `/review/order?orderId=` | 查询订单评价 |
| GET | `/review/shop?merchantId=&limit=` | 店铺评分概览 + 最近评价 |

### 骑手端（需要骑手 token）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/rider/hall` | 订单大厅：已支付、未被接走的外卖订单 |
| POST | `/rider/take?orderId=&riderId=` | 抢单（校验 6 单上限，先到先得） |
| GET | `/rider/orders?riderId=` | 我的在途订单，按楼号从小到大排序 |
| POST | `/rider/start?orderId=&riderId=` | 开始配送（已接单 -> 配送中） |
| POST | `/rider/complete?orderId=&riderId=` | 确认送达：订单完成，骑手 +2.5 元，商家结算 |
| GET | `/rider/history?riderId=&limit=` | 最近完成的配送单 |
| GET | `/rider/stat?riderId=` | 在途单数 / 今日完成 / 今日收入 / 钱包余额 |

### 管理员模式（食堂负责人，需要 adminToken）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/admin/login` | 用固定凭据登录，body `{username,password}`，返回 `adminToken`（唯一免校验 adminToken 的接口） |
| POST | `/admin/logout` | 退出并吊销当前 adminToken |
| GET | `/admin/overview` | 待派单订单 + 骑手负载 + 最近发单记录 |
| GET | `/admin/orderDishes?orderId=` | 查看订单菜品明细（发单前核对内容） |
| POST | `/admin/dispatch?orderId=&riderId=` | 发单给指定骑手（成功返回「已发送」，失败返回原因，两种情况都留记录） |
| GET | `/admin/records?limit=` | 发单记录，含发送失败 / 已发送 / 骑手已接收 / 已完成 |

### 商家端

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/mainMerchantPage/addDish` | 新增菜品，返回 `dishId` |
| POST | `/mainMerchantPage/changeDish` | 修改菜品，`dishId` 必传 |
| GET | `/mainMerchantPage/changeStatus?status=&orderId=` | 修改订单状态（默认 3 = 出餐） |
| GET | `/mainMerchantPage/changeDishStatus?status=&dishId=` | 菜品上架（1）/ 下架（0） |
| POST | `/mainMerchantPage/changeMerchantExpand` | 修改店铺信息 |
| GET | `/mainMerchantPage/allDishesCheck?merchantId=&page=&rows=` | 查看本店全部菜品（含下架） |
| GET | `/mainMerchantPage/allOrdersCheck?merchantId=&page=&rows=` | 查看本店订单 |
| GET | `/mainMerchantPage/orderDishes?orderId=` | 查看本店某订单的菜品明细 |
| GET | `/mainMerchantPage/merchantExpandInfo?merchantId=` | 查看本店店铺信息 |
| GET | `/mainMerchantPage/verifyPickup?orderId=&merchantId=&code=` | 核销自提订单：校验 4 位核销码后完成订单并结算 |
| GET | `/mainMerchantPage/prepStats?merchantId=` | 今日备餐统计：按菜品汇总待出餐/已出餐订单的份数 |
| GET | `/mainMerchantPage/salesDaily?merchantId=&days=` | 近 N 天每日销售额（已完成订单） |
| GET | `/mainMerchantPage/salesDishes?merchantId=&days=&limit=` | 近 N 天菜品销量排行 |
| GET | `/review/merchant?merchantId=&limit=` | 商家端评价列表 |
| POST | `/review/reply?reviewId=&merchantId=&reply=` | 商家回复评价 |

## 前端页面

前端位于 `ui/`，是纯 HTML/CSS/JS 单页应用（hash 路由），通过后端 `/ui/` 路径访问，与后端同源，无需额外跨域配置。

页面范围：

- 公共：登录、注册（买家 / 商家 / 骑手三选一、可选头像）、商家开店信息
- 买家：商家列表、热销推荐、菜品搜索（标签/口语化）、店铺点菜 + 购物车、菜品收藏、结算（自提 / 外卖，自提可预约取餐时间，外卖填地址并加 2.5 元配送费）、订单详情（含取餐核销码、评价入口）、个人中心（头像昵称 + 余额 + 分状态订单）
- 商家：概览（含今日备餐统计）、菜品管理（含库存与标签）、订单管理（含配送方式、地址、骑手状态、核销取餐）、销售报表（近 7 天柱状图 + 热销 TOP10）、评价管理（回复学生评价）、店铺信息、钱包个人中心
- 骑手：骑手中心（收入 / 在途 / 路线预览）、订单大厅（抢单）、我的配送（按楼号排序，开始配送 / 确认送达）、我的（钱包与历史）
- 食堂负责人（管理员模式）：`#/admin-login` 固定凭据登录、`#/admin` 发单看板（订单内容核对 + 选骑手 + 发单确认）、`#/admin-records` 发送记录（状态跟踪，15 秒自动刷新）

## 本地运行

前置环境：JDK 17、Maven 3.9+、MySQL 8.x（可选：阿里云 OSS，用于图片上传）。

1. 创建数据库：

```sql
CREATE DATABASE BigWorkDemoTest
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
```

2. 按开发记录中的建表语句建表，并配置 `src/main/resources/application.yml` 的数据源。

3. 启动后端：

```bash
mvn spring-boot:run
```

4. 打开前端：

```text
http://127.0.0.1:8080/ui/index.html
```

## Docker 一键运行

发行包（`校园食堂订餐外卖系统-Docker版-*.zip`）已内置 `app.jar` 与 `ui/`，收件人只需安装 Docker Desktop，解压后在目录内执行：

```bash
docker compose up -d --build
```

访问 `http://localhost:8080/ui/index.html` 即可，MySQL 会自动初始化（库名 `bigworkdemotest`，`init.sql` 首次启动自动导入）。

从源码运行 Docker 时，先执行 `mvn clean package`，把 `target/Demo-0.0.1-SNAPSHOT.jar` 复制为根目录的 `app.jar`，再执行上面的 compose 命令。

## 已知限制

- 密码为明文存储，且 JWT 载荷中包含密码，仅适用于课程演示。
- JWT 签名密钥、OSS AccessKey 目前硬编码在 `application.yml` 中，提交或部署前需改为环境变量并妥善保管。
- 收货地址为下单时手填，没有地址簿 / 默认地址功能；结算页会记住上一次填写的地址方便复用。
- 楼号靠正则从地址文本里解析（如「3号楼」「12栋」），地址里没有楼号的订单会排在配送路线最后。
- 食堂负责人只能发单，没有改派 / 撤回 / 订单超时回收；发单记录里的「已接收」依赖骑手点击「开始配送」，骑手一直不点则会停留在「已发送」。
- 管理员会话存在服务端内存，服务重启后需要重新登录；多实例部署时需换成共享存储（如 Redis）。
- 骑手没有实时定位和轨迹，配送路线是按楼号静态排序。
- 评价是整单评价（一单一评），不支持按菜品分别打分和图片评价。
- 菜品搜索是“标签 + 同义词映射”的轻量语义，不是真正的 Embedding 向量检索。
- 库存扣减用的是数据库乐观锁（version + 条件更新），单库可靠，但没有做分布式锁或库存预占。
- 商家店铺信息没有回显接口，店铺信息编辑页只能填写需要修改的字段。
- 商家暂不能手动接单，订单状态流转为：支付 -> 出餐 -> 完成（自提由买家确认，外卖由骑手送达确认）。
- 食堂负责人的固定凭据写在 `application.yml`（可用环境变量覆盖），生产环境应改为独立配置中心或强哈希校验。

## 安全提示

本项目用于课程演示和学习。若部署到公网，至少需要：密码改为强哈希存储、JWT 移除密码并改用环境变量管理密钥、把数据库与 OSS 密钥移出源码、对上传文件做类型与大小校验、为支付和结算增加并发测试与审计。
