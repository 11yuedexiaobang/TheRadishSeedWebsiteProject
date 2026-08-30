// 演示数据重构：每部漫画独立成一个项目，并给测试账号分配不同的负责作品
// 运行：node scripts/restructure-demo.js
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const POSITION = { translator: '翻译', proofreader: '校对', typesetter: '嵌字', supervisor: '监修' };

// 每部漫画 → 负责该作品的测试账号
const ASSIGN = {
  '女孩们×吸血鬼': ['translator', 'proofreader'],
  '声优广播的台前幕后': ['translator', 'supervisor'],
  '异世界魔法少女 Magical Haruna': ['typesetter'],
  '百合奸拼盘': ['proofreader', 'typesetter'],
  '放学后的恐怖短剧': ['supervisor'],
};

async function run() {
  const admin = await prisma.user.findUnique({ where: { username: 'admin' } });
  const mangas = await prisma.manga.findMany({ where: { deletedAt: null } });

  for (const m of mangas) {
    // 每个作品一个独立项目（负责人 admin）
    const proj = await prisma.project.create({
      data: { name: m.title, description: `「${m.title}」汉化项目`, managerId: admin.id },
    });
    // 把漫画归到新项目
    await prisma.manga.update({ where: { id: m.id }, data: { projectId: proj.id } });

    // 给作品分配负责成员
    const users = ASSIGN[m.title] || [];
    for (const uname of users) {
      const user = await prisma.user.findUnique({ where: { username: uname } });
      if (!user) continue;
      await prisma.member.upsert({
        where: { projectId_userId: { projectId: proj.id, userId: user.id } },
        update: {},
        create: {
          projectId: proj.id,
          userId: user.id,
          position: POSITION[uname] || '组员',
          firstContact: new Date(),
        },
      });
    }
    console.log(`✅ 作品「${m.title}」→ 独立项目，负责成员: ${users.join(', ') || '无'}`);
  }

  // 旧的冒烟测试稿件清空（各作品流程从零开始）
  const del = await prisma.submission.deleteMany({});
  console.log(`🧹 已清空旧测试稿件: ${del.count} 条`);

  console.log('完成');
}

run().catch((e) => { console.error('失败:', e); process.exit(1); }).finally(() => prisma.$disconnect());
