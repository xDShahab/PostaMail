import { test, expect } from '@playwright/test';
test('landing navigation, interactive preview, FAQ and responsive layouts',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');
 await expect(page.getByRole('heading',{level:1})).toContainText('زیرساختِ خودتان.');
 await expect(page.locator('.landing-header img')).toBeVisible();
 expect(await page.locator('.landing-header img').evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
 await page.locator('.demo-sidebar').getByRole('button',{name:'دامنه‌ها',exact:true}).click();
 await expect(page.locator('.demo-domains')).toContainText('your-domain.com');
 await page.locator('.demo-sidebar').getByRole('button',{name:'API و ارسال',exact:true}).click();
 await expect(page.locator('.demo-api')).toContainText('/api/v1/messages');
 await page.locator('.demo-sidebar').getByRole('button',{name:'صندوق ورودی',exact:true}).click();
 await expect(page.locator('.demo-mails')).toBeVisible();
 const faq=page.getByRole('button',{name:'آیا ورود پیام‌ها به Inbox تضمین می‌شود؟'});await faq.click();await expect(faq).toHaveAttribute('aria-expanded','true');await expect(page.locator('#faq-answer-3')).toBeVisible();
 for(const width of [1440,1024,768,390,360,320]){await page.setViewportSize({width,height:900});await page.evaluate(()=>window.scrollTo(0,0));expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),`landing overflow at ${width}`).toBe(false);}
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'باز کردن منو',exact:true}).click();await page.getByRole('navigation',{name:'بخش‌های معرفی'}).getByRole('link',{name:'امکانات',exact:true}).click();await expect(page.getByRole('button',{name:'باز کردن منو',exact:true})).toHaveAttribute('aria-expanded','false');
 await page.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=500){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,60));}window.scrollTo(0,0);});
 await page.screenshot({path:'artifacts/landing-mobile.png',fullPage:true,animations:'disabled'});
 await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:'artifacts/landing-desktop.png',fullPage:true,animations:'disabled'});
 await page.getByRole('link',{name:'ورود به پنل',exact:true}).click();await expect(page).toHaveURL(/\/app$/);await expect(page.getByLabel('ایمیل مدیر',{exact:true})).toBeVisible();await page.screenshot({path:'artifacts/login-desktop.png',fullPage:true});
 expect(errors).toEqual([]);
});
test('workspace skeleton follows the real pending session request',async({page})=>{let release!:()=>void;const gate=new Promise<void>(r=>release=r);await page.route('**/api/session',async route=>{await gate;await route.continue();});await page.goto('/app');await expect(page.getByRole('status',{name:'در حال بارگیری فضای ایمیل'})).toBeVisible();await page.screenshot({path:'artifacts/workspace-skeleton.png',animations:'disabled'});release();await expect(page.getByLabel('ایمیل مدیر',{exact:true})).toBeVisible();});
