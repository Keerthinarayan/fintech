import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AnimatedButton } from "@/components/ui/animated-button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

import { 
  Play, 
  Search,
  Clock,
  Star,
  Users
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";

const Learn = () => {
  const featuredVideos = [
    {
      id: 1,
      title: "How Does the Stock Market Work?",
      description: "Learn the fundamentals of stock market mechanics and trading",
      duration: "15:20",
      instructor: "Financial Educator",
      rating: 4.9,
      students: "2.3M",
      videoUrl: "https://youtu.be/A7fZp9dwELo?si=v-LPgQEMMxwOaGnX",
      thumbnail: "https://img.youtube.com/vi/A7fZp9dwELo/maxresdefault.jpg",
      category: "stocks",
      level: "Beginner"
    },
    {
      id: 2,
      title: "What is SIP?",
      description: "Systematic Investment Plans explained with real examples and calculations",
      duration: "18:30",
      instructor: "Investment Expert",
      rating: 4.8,
      students: "1.8M",
      videoUrl: "https://youtu.be/pHJpTZcmeFU?si=_res-FN6FRoFY5Ci",
      thumbnail: "https://img.youtube.com/vi/pHJpTZcmeFU/maxresdefault.jpg",
      category: "savings",
      level: "Intermediate"
    },
    {
      id: 3,
      title: "What is SWP?",
      description: "How to create regular income from your investments using Systematic Withdrawal Plans",
      duration: "16:40",
      instructor: "Financial Planner",
      rating: 4.6,
      students: "950K",
      videoUrl: "https://youtu.be/fEobhU3ECXw?si=DtZLUIEAO-BiZcSt",
      thumbnail: "https://img.youtube.com/vi/fEobhU3ECXw/maxresdefault.jpg",
      category: "savings",
      level: "Advanced"
    },
    {
      id: 4,
      title: "What is Compounding?",
      description: "Learn how compounding can turn small investments into massive wealth over time",
      duration: "12:45",
      instructor: "Wealth Coach",
      rating: 4.9,
      students: "3.1M",
      videoUrl: "https://youtu.be/2NIC9JhhdzU?si=4HC_22rn3Ihuu06c",
      thumbnail: "https://img.youtube.com/vi/2NIC9JhhdzU/maxresdefault.jpg",
      category: "basics",
      level: "Beginner"
    },
    {
      id: 5,
      title: "How to Trick Your Brain Into Saving Money Effortlessly",
      description: "Psychological tricks and strategies to make saving money automatic and painless",
      duration: "14:20",
      instructor: "Behavioral Finance Expert",
      rating: 4.7,
      students: "1.5M",
      videoUrl: "https://youtu.be/Qo9YlbaESas?si=379Mb16aGLK404Mi",
      thumbnail: "https://img.youtube.com/vi/Qo9YlbaESas/maxresdefault.jpg",
      category: "savings",
      level: "Beginner"
    },
    {
      id: 6,
      title: "What is Mutual Funds?",
      description: "Expert strategies for selecting high-performing mutual funds for your portfolio",
      duration: "25:15",
      instructor: "Fund Manager",
      rating: 4.8,
      students: "1.2M",
      videoUrl: "https://youtu.be/PbldLCsspgE?si=NQqcpWu36OuNLppw",
      thumbnail: "https://img.youtube.com/vi/PbldLCsspgE/maxresdefault.jpg",
      category: "mutual-funds",
      level: "Intermediate"
    },
    {
      id: 7,
      title: "What is Insurance?",
      description: "Term vs whole life insurance, health insurance, and comprehensive protection strategies",
      duration: "22:10",
      instructor: "Insurance Advisor",
      rating: 4.8,
      students: "1.1M",
      videoUrl: "https://youtu.be/3ctoSEQsY54?si=CV6QFDsa_Hc66KoB",
      thumbnail: "https://img.youtube.com/vi/3ctoSEQsY54/maxresdefault.jpg",
      category: "insurance",
      level: "Beginner"
    }
  ];

  const getLevelColor = (level) => {
    switch (level) {
      case "Beginner": return "bg-success/20 text-success border-success/30";
      case "Intermediate": return "bg-warning/20 text-warning border-warning/30";
      case "Advanced": return "bg-destructive/20 text-destructive border-destructive/30";
      default: return "bg-muted/20 text-muted-foreground border-muted/30";
    }
  };

  return (
    <div className="min-h-screen bg-transparent relative"><Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Finance Teacher</h1>
            <p className="text-muted-foreground">Master your finances with expert-led courses and tutorials</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search courses..." className="pl-9 w-64" />
            </div>
          </div>
        </div>

        <div className="space-y-6">
            <div className="grid gap-6">
              {featuredVideos.map((video) => (
                <Card key={video.id} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                  <CardContent className="p-0">
                    <div className="flex flex-col md:flex-row">
                      <div className="relative md:w-80 h-48 md:h-auto">
                        <img 
                          src={video.thumbnail} 
                          alt={video.title}
                          className="w-full h-full object-cover rounded-l-lg"
                        />
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center rounded-l-lg">
                          <AnimatedButton size="sm" className="rounded-full bg-white/20 hover:bg-white/30 border-0">
                            <Play className="w-5 h-5 text-white" />
                          </AnimatedButton>
                        </div>
                        <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                          {video.duration}
                        </div>
                      </div>
                      
                      <div className="flex-1 p-6">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg text-foreground mb-2">{video.title}</h3>
                            <p className="text-sm text-muted-foreground mb-3">{video.description}</p>
                          </div>
                          <Badge variant="outline" className={getLevelColor(video.level)}>
                            {video.level}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                            <span className="font-medium text-foreground">{video.instructor}</span>
                            <div className="flex items-center space-x-1">
                              <Star className="w-4 h-4 fill-warning text-warning" />
                              <span>{video.rating}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Users className="w-4 h-4" />
                              <span>{video.students}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Clock className="w-4 h-4" />
                              <span>{video.duration}</span>
                            </div>
                          </div>
                          <AnimatedButton 
                            className="bg-gradient-to-r from-primary to-success"
                            onClick={() => window.open(video.videoUrl, '_blank')}
                          >
                            Watch Now
                          </AnimatedButton>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
        </div>
      </main>
    </div>
  );
};

export default Learn;
