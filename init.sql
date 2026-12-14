
CREATE DATABASE IF NOT EXISTS food_order DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE food_order;

-- auto-generated definition
create table if not exists dish
(
    dish_id     int auto_increment comment '菜品主键ID'
        primary key,
    dish_name   varchar(100)      not null comment '菜品名称',
    tags        varchar(200)      null comment '菜品标签，逗号分隔，如 清淡,早餐,低脂',
    merchant_id bigint            not null comment '所属商家id，关联商家表',
    price       decimal(10, 2)    not null comment '菜品价格，最多10位数字，2位小数',
    image       varchar(255)      null comment '菜品图片url',
    status      tinyint default 1 null comment '状态：1上架 0下架',
    stock       int default 100   not null comment '库存',
    version     int default 0     not null comment '乐观锁版本号',
    updated_at  datetime          null comment '更新时间',
    renew_at    datetime          null comment '刷新/重新上架时间'
)
    comment '菜品表';

-- auto-generated definition
create table if not exists dish_order
(
    order_id    int auto_increment comment '订单主键（唯一）'
        primary key,
    user_id     int                                not null comment '买家id',
    merchant_id int                                not null comment '商家id',
    sum_price   decimal(12, 2)                     not null comment '订单总金额',
    created_at  datetime default CURRENT_TIMESTAMP null comment '订单创建时间',
    status      tinyint  default 1                 null comment '状态栏 1是未支付 2是已支付 3是已完成',
    finish_at   datetime                           null comment '订单完成时间',
    remark      varchar(100)                       null comment '订单备注',
    address     varchar(255)                       null comment '收货地址：商家据此把餐送到买家手里',
    delivery_type tinyint  default 0                not null comment '配送方式：0自提 1外卖',
    delivery_fee  decimal(6, 2) default 0.00        not null comment '配送费',
    building_no   int                               null comment '楼号，用于骑手路线排序',
    pickup_time   datetime                          null comment '预约自取时间（自提订单可选）',
    pickup_code   varchar(8)                        null comment '自提核销码（4位数字）',
    rider_id      int                               null comment '骑手id',
    rider_status  tinyint  default 0                not null comment '0待接单 1已接单 2配送中 3已送达',
    dispatch_type tinyint  default 0                not null comment '0未接 1管理员派单 2骑手抢单',
    accepted_at   datetime                          null comment '接单时间',
    delivered_at  datetime                          null comment '送达时间',
    index idx_rider_status (rider_id, rider_status)
)
    comment '订单表';

-- 食堂负责人（管理员模式）发单记录
create table if not exists dispatch_record
(
    id            int auto_increment comment '记录主键'
        primary key,
    order_id      int                                not null comment '订单id',
    rider_id      int                                not null comment '骑手id',
    rider_name    varchar(50)                        null comment '骑手用户名',
    admin_name    varchar(50)                        not null comment '发单管理员',
    status        tinyint  default 1                 not null comment '0发送失败 1已发送 2骑手已接收 3已完成',
    reason        varchar(255)                       null comment '失败/状态说明',
    order_content varchar(500)                       null comment '订单内容快照',
    address       varchar(255)                       null comment '收货地址快照',
    sum_price     decimal(12, 2)                     null comment '订单金额快照',
    created_at    datetime default CURRENT_TIMESTAMP null comment '发单时间',
    accepted_at   datetime                           null comment '骑手接收时间',
    delivered_at  datetime                           null comment '送达时间',
    index idx_order (order_id),
    index idx_status (status)
)
    comment '管理员发单记录';

-- 买家菜品收藏
create table if not exists favorite
(
    id          int auto_increment comment '主键'
        primary key,
    user_id     int      not null comment '买家id',
    dish_id     int      not null comment '菜品id',
    merchant_id int      not null comment '所属商家id',
    created_at  datetime default CURRENT_TIMESTAMP null comment '收藏时间',
    constraint uk_user_dish
        unique (user_id, dish_id),
    index idx_user (user_id)
)
    comment '买家菜品收藏';

-- 订单评价（一单一评，商家可回复）
create table if not exists review
(
    id          int auto_increment comment '主键'
        primary key,
    order_id    int          not null comment '订单id',
    user_id     int          not null comment '买家id',
    merchant_id int          not null comment '商家id',
    rating      tinyint      not null comment '评分1-5',
    content     varchar(500) null comment '评价内容',
    reply       varchar(500) null comment '商家回复',
    reply_at    datetime     null comment '回复时间',
    created_at  datetime default CURRENT_TIMESTAMP null comment '评价时间',
    constraint uk_order
        unique (order_id),
    index idx_merchant (merchant_id)
)
    comment '订单评价';

-- auto-generated definition
create table if not exists merchant_expand
(
    id               bigint auto_increment comment '主键ID'
        primary key,
    merchant_id      bigint                             not null comment '关联user表商家id',
    merchant_name    varchar(50)                        not null comment '商家名字',
    merchant_role    tinyint  default 1                 null comment '店铺的种类关联表merchant_role默认为1综合类型',
    background_image varchar(100)                       null comment '商家背景图',
    position         varchar(200)                       null comment '商家地址',
    order_sum        int      default 0                 null comment '累计完成订单数量',
    created_at       datetime default CURRENT_TIMESTAMP null comment '创建时间',
    updated_at       datetime default CURRENT_TIMESTAMP null on update CURRENT_TIMESTAMP comment '更新时间',
    phone_number     varchar(11)                        null comment '商家电话号码',
    constraint uk_merchant_id
        unique (merchant_id)
)
    comment '商家扩展信息表';

-- auto-generated definition
create table if not exists merchant_role
(
    id        tinyint     not null comment '品类编号'
        primary key,
    role_name varchar(30) not null comment '品类名称'
)
    comment '商家品类枚举表';

-- auto-generated definition
create table if not exists order_preview
(
    order_id         bigint         not null comment '订单id，不唯一，同一订单的多个菜品共用',
    user_id          bigint         not null comment '下单用户id，关联user表',
    merchant_id      bigint         not null comment '商家id，关联user表商家',
    dish_id          int            not null comment '菜品id，关联dish表',
    dish_name        varchar(100)   null comment '菜品名称',
    dish_num         int default 1  not null comment '菜品数量',
    dish_sum_price   decimal(10, 2) null comment '同种菜品的总价格',
    dish_image       varchar(255)   null comment '菜品图片地址',
    order_preview_id bigint auto_increment comment '订单明细自增主键'
        primary key
)
    comment '订单菜品预览表';

create index idx_op_order_id
    on order_preview (order_id);

-- auto-generated definition
create table if not exists order_status
(
    status_id tinyint auto_increment comment '订单状态id，主键唯一'
        primary key,
    status    varchar(30) not null comment '订单状态名称'
)
    comment '订单状态枚举表';

-- auto-generated definition
create table if not exists role
(
    role_id   bigint auto_increment comment '角色主键id'
        primary key,
    role_name varchar(50) not null comment '角色名称',
    constraint uk_sys_role_name
        unique (role_name)
)
    comment '角色表';

-- auto-generated definition
create table if not exists user
(
    id         int auto_increment comment '主键id'
        primary key,
    username   varchar(50)                        not null comment '用户名',
    name       varchar(20)                        null comment '用户自定义名称',
    password   varchar(60)                        not null comment '用户密码',
    image      varchar(255)                       null comment '用户头像上传',
    created_at datetime                           null comment '创建时间',
    updated_at datetime default CURRENT_TIMESTAMP null on update CURRENT_TIMESTAMP comment '账户修改时间',
    role_id    bigint                             not null comment '用户身份',
    wallet     decimal(10, 2)                     not null comment '用户资产',
    constraint username
        unique (username)
)
    comment '用户表';

-- 查入用户角色枚举
INSERT INTO bigworkdemotest.role (role_id, role_name) VALUES (1, 'buyer');
INSERT INTO bigworkdemotest.role (role_id, role_name) VALUES (2, 'merchant');
INSERT INTO role (role_id, role_name) VALUES (3, 'rider');

-- 插入商家角色枚举
INSERT INTO bigworkdemotest.merchant_role (id, role_name) VALUES (1, '综合');
INSERT INTO bigworkdemotest.merchant_role (id, role_name) VALUES (2, '面食');
INSERT INTO bigworkdemotest.merchant_role (id, role_name) VALUES (3, '快餐');
INSERT INTO bigworkdemotest.merchant_role (id, role_name) VALUES (4, '炸鸡汉堡');
INSERT INTO bigworkdemotest.merchant_role (id, role_name) VALUES (5, '奶茶饮品');
INSERT INTO bigworkdemotest.merchant_role (id, role_name) VALUES (6, '烧烤炸串');
INSERT INTO bigworkdemotest.merchant_role (id, role_name) VALUES (7, '粥粉面点');
INSERT INTO bigworkdemotest.merchant_role (id, role_name) VALUES (8, '水果捞甜品');
INSERT INTO bigworkdemotest.merchant_role (id, role_name) VALUES (9, '麻辣烫冒菜');
INSERT INTO bigworkdemotest.merchant_role (id, role_name) VALUES (10, '轻食沙拉');
INSERT INTO bigworkdemotest.merchant_role (id, role_name) VALUES (11, '卤味熟食');
INSERT INTO bigworkdemotest.merchant_role (id, role_name) VALUES (12, '饺子馄饨');

-- 插入订单状态枚举
INSERT INTO bigworkdemotest.order_status (status_id, status) VALUES (1, '未支付状态');
INSERT INTO bigworkdemotest.order_status (status_id, status) VALUES (2, '已经支付状态');
INSERT INTO bigworkdemotest.order_status (status_id, status) VALUES (3, '商家已出餐状态');
INSERT INTO bigworkdemotest.order_status (status_id, status) VALUES (4, '订单已完成状态');
