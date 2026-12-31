import {expect,test} from '@playwright/test';
test('former age refusal does not block browsing',async({page,context})=>{
 await context.addCookies([{name:'vafa_age',value:'no',url:'http://127.0.0.1:3100'}]);
 await page.goto('/fa/products/onyx');
 await expect(page.locator('.product-detail')).toBeVisible();
 await expect(page.getByRole('dialog')).toHaveCount(0);
});
