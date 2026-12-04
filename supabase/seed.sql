-- 种子数据
insert into public.tracks (id, name, platforms, face, difficulty, cost, heat, life, monetize, description) values
('image','男生形象改造 / 自律健身', ARRAY['抖音','小红书','B站'], '露脸','中','300-1000元',92,'正火','带货护肤/运动装备','30天打卡、前后对比'),
('ai-money','AI工具 + 副业搞钱', ARRAY['抖音','B站','小红书'], '可露可不露','低','0-500元',95,'正火','课程/社群/分佣','AI工具实测、副业拆解'),
('food','美食探店 / 城市生活', ARRAY['抖音','小红书','视频号'], '可露可不露','低','500-1000元',88,'正火','团购分佣','100元吃遍夜市'),
('dance','舞蹈 / 变装', ARRAY['抖音','B站'], '露脸','中高','300元',90,'正火','商单 + 直播','韩舞、宅舞、手势舞、变装')
on conflict (id) do nothing;
