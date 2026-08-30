// 种子脚本：创建初始管理员 + 默认站点设置 + 可选演示数据
// 运行方式：npm run seed
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const DEFAULT_SETTINGS = {
  siteName: '萝卜子汉化组',
  siteDescription: '专注于优质漫画汉化的团队',
  joinQrImageUrl:
    'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=http%3A%2F%2Flocalhost%3A3000',
};

async function seedSettings() {
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await prisma.setting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }
  console.log('✅ 默认站点设置已写入');
}

async function seedDemoData() {
  const count = await prisma.manga.count();
  if (count > 0) {
    console.log('⏭️  已存在漫画数据，跳过演示数据');
    return;
  }

  const admin = await prisma.user.findUnique({ where: { username: 'admin' } });
  if (!admin) return;

  // 演示项目（标题不含「汉化组」）
  const project = await prisma.project.create({
    data: {
      name: '女孩们×吸血鬼',
      description: '由萝卜子汉化组负责的连载漫画汉化项目',
      managerId: admin.id,
    },
  });

  // 演示漫画（含展示字段）
  const mangas = [
    {
      title: '女孩们×吸血鬼',
      originalTitle: 'ガールズ×ヴァンパイア',
      author: 'みかみてれん',
      artist: '千種みのり',
      genre: '百合,奇幻',
      status: 'ongoing',
      length: '长篇连载',
      magazine: 'コミック百合姫',
      synopsis: '讲述少女们与吸血鬼之间既甜蜜又危险的故事。',
      originalUrl: 'https://example.com/girls-vampire',
      chapters: 12,
    },
    {
      title: '声优广播的台前幕后',
      originalTitle: '声優ラジオのウラオモテ',
      author: '卷本梅實',
      genre: '百合,日常',
      status: 'ongoing',
      length: '长篇连载',
      magazine: "电击G's magazine",
      synopsis: '台前光鲜的声优偶像，台后不为人知的真实日常。',
      chapters: 8,
    },
    {
      title: '异世界魔法少女 Magical Haruna',
      originalTitle: '異世界魔法少女ラジカル☆ハルナ',
      author: '赤瀬とまと',
      genre: '魔法少女,异世界',
      status: 'ongoing',
      length: '长篇连载',
      synopsis: '魔法少女在异世界大显身手的热血冒险。',
      chapters: 20,
    },
    {
      title: '百合奸拼盘',
      originalTitle: '百合姦オードブル',
      author: '若鶏にこみ',
      genre: '百合',
      status: 'completed',
      length: '漫画合集',
      synopsis: '多种多样的百合短篇合集。',
      chapters: 15,
    },
    {
      title: '放学后的恐怖短剧',
      originalTitle: '放課後のグランギニョル',
      author: '天海杏菜',
      genre: '恐怖,悬疑',
      status: 'ongoing',
      length: '长篇连载',
      synopsis: '铃声响起时，少女的微笑将变成肉块——',
      chapters: 9,
    },
  ];

  for (const m of mangas) {
    const created = await prisma.manga.create({
      data: { ...m, projectId: project.id },
    });
    // 生成演示章节
    for (let i = 1; i <= m.chapters; i++) {
      await prisma.chapter.create({
        data: {
          mangaId: created.id,
          chapterNumber: i,
          title: `第${i}话`,
          releaseDate: new Date(Date.now() - (m.chapters - i) * 7 * 24 * 3600 * 1000),
        },
      });
    }
  }

  // 管理员加入项目成为组长
  await prisma.member.create({
    data: {
      projectId: project.id,
      userId: admin.id,
      position: '翻译',
      role: '组长',
      firstContact: new Date(),
    },
  });

  console.log(`✅ 演示数据已创建：1 个项目 / ${mangas.length} 部漫画（含章节）`);
}

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@example.com',
      password: hashedPassword,
      role: 'admin',
      name: '管理员',
      isVerified: true,
    },
  });

  console.log('✅ 初始管理员已创建/确认:', admin.username, `/ ${admin.email}`);
  console.log('   默认密码: Admin@12345（生产环境请通过 SEED_ADMIN_PASSWORD 环境变量覆盖后立即修改）');

  await seedSettings();
  await seedDemoData();
}

main()
  .catch((e) => {
    console.error('种子脚本执行失败:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
