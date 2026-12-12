import { tools } from '@/lib/tools';
import ToolCard from '@/components/ToolCard';
import { gotenbergUrl } from '@/lib/server/gotenberg';

export const dynamic = 'force-dynamic';

export default function Home() {
  const needsSetup = new Set<string>();
  if (!gotenbergUrl('health')) {
    ['word_to_pdf', 'excel_to_pdf', 'powerpoint_to_pdf', 'pdf_archive'].forEach(id => needsSetup.add(id));
  }
  if (!process.env.APRYSE_DOCPUB_PATH || !process.env.APRYSE_LICENSE_KEY) {
    needsSetup.add('pdf_to_excel');
    needsSetup.add('pdf_to_powerpoint');
  }
  return (
    <div className="flex flex-col items-center">
      {/* Hero Section */}
      {/* Hero Section */}
      <section className="w-full text-center py-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden mt-20">
        <div className="absolute top-10 left-10 animate-bounce delay-100 opacity-20 hidden lg:block">
          <span className="text-8xl">🍽️</span>
        </div>
        <div className="absolute top-20 right-20 animate-bounce delay-700 opacity-20 hidden lg:block">
          <span className="text-8xl">📄</span>
        </div>
        <div className="absolute bottom-10 left-20 animate-pulse delay-300 opacity-20 hidden lg:block">
          <span className="text-8xl">🧂</span>
        </div>

        <h1 className="text-5xl sm:text-7xl font-black text-[#1F2937] tracking-tight mb-8 relative z-10 drop-shadow-sm">
          We are <span className="text-[#E5322D] inline-block hover:scale-110 transition-transform cursor-default">hungry!</span> <br />
          <span className="bg-[#E5322D] text-white px-4 py-2 rounded-2xl transform -rotate-2 inline-block shadow-lg mt-4">I EAT PDF</span> devours your docs.
        </h1>
        <p className="text-xl sm:text-3xl text-gray-600 max-w-3xl mx-auto mb-12 font-bold leading-relaxed relative z-10">
          Feed us your PDFs. We <span className="text-[#E5322D]">chew</span> them up, <span className="text-[#FFD700] text-shadow">merge</span> them, and spit them back out exactly how you want them. <br /><span className="italic opacity-70 text-lg mt-2 block">Nom nom nom! 😋</span>
        </p>
      </section>

      {/* Feature Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {tools.map((tool) => (
            <ToolCard
              key={tool.id}
              title={tool.title}
              description={tool.description}
              icon={tool.icon}
              href={tool.href}
              color={tool.color}
              status={needsSetup.has(tool.id) ? 'setup_required' : tool.status}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
