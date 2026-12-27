import React from 'react';
import { Link } from 'react-router-dom';
import { Crosshair } from 'lucide-react';
import { Button } from '@client/src/components/ui/button';

const NotFound: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground px-6">
      <div className="text-center space-y-4 max-w-md">
        <span className="target-ring is-wrong !w-16 !h-16 mx-auto" aria-hidden="true" />
        <div className="font-mono text-5xl font-bold text-primary tnum">404</div>
        <h1 className="font-display text-2xl">这一枪脱靶了</h1>
        <p className="text-sm text-muted-foreground">你访问的靶道不存在，或者已经被移出靶场。</p>
        <Button asChild>
          <Link to="/">
            <Crosshair className="size-4" />
            返回学习地图
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
