---
title: "Kestra Cloud Billing: Plans, Payments, and Invoices"
h1: Billing in Kestra Cloud
description: Start a Kestra Cloud subscription, read your usage and invoices, set a usage budget, and change or cancel your plan.
sidebarTitle: Billing
icon: /src/contents/docs/icons/admin.svg
editions: ["Cloud"]
---

Start, pay for, change, and cancel your Kestra Cloud subscription from the **Billing** page in [Console](../06.console/index.md).

Kestra uses [Stripe](https://stripe.com) for payments. The payment form on the Billing page is Stripe's own form, so your card details go straight to Stripe and never reach Kestra. Stripe also calculates the tax, sends your invoices, and retries a failed payment.

## Who can see Billing

Billing access is a permission on your Console organization, separate from the users of your Kestra instance. See [members and permissions](../06.console/index.md#members-and-permissions).

| Billing permission | What the member can do |
| --- | --- |
| **None** | No Billing page. The **Member** preset has no Billing access. |
| **Read** | See the Billing page, usage and recent invoices. In place of the action buttons, Read members see a message telling them to ask a member with **Write** access. |
| **Write** | Also subscribe, change or cancel the plan, set the usage budget, pay an open invoice, see all invoices, and open **Billing details**. The **Admin** preset has Write. |

## During your trial

You can subscribe at any time during your trial. A banner on the Billing page shows how many days are left.

Usage during the trial is never billed. The Billing page shows it with what it would cost at paid rates, so you can estimate your plan.

When the trial ends, your instance keeps running until the date in the banner, then it stops. If you subscribe after that, it starts again once the first payment goes through.

## Start a subscription

1. In Console, open **Billing**.
2. **Plan:** choose **Monthly** or **Yearly**. For each instance, set the **Tenants** (1 included) and the **Concurrency slots** (8 included), then click **Continue**.
3. **Billing details:** enter your card, billing address, company name and tax ID. Your card isn't charged at this step.
4. **Review and start:** check the subtotal, the tax (if applicable) and the amount due today, then click **Pay {amount} and start subscription**. Your bank may ask you to confirm the payment.

The subscription is ready a few seconds after the payment. If the page still says it is being set up after two minutes, refresh it later: the payment went through.

Good to know:

- **Card only.** The Billing page accepts cards only. To pay by bank transfer, contact [Kestra support](mailto:support@kestra.io).
- **Yearly is one payment.** On the yearly term, the plan fee is charged once a year, so check your card limit. About 60 days before a yearly renewal, you get a reminder email.
- **Usage is billed monthly** on both terms, on top of the plan fee.
- **More instances or longer log retention.** The plan builder doesn't offer them, and log retention is 7 days by default. To get either, [contact sales](https://kestra.io/demo).
- **Billing entity.** If your billing address is in the United States, Canada, Mexico, Central or South America, or the Caribbean, Kestra Technologies Inc. bills you. Anywhere else, Kestra Technologies SAS (France) does. See the [Terms of Service](https://kestra.io/kestra-cloud-terms-of-service).
- **Currency.** You pay in euros if your billing address is in the European Union, Norway, Iceland, Liechtenstein, the United Kingdom or Switzerland, and in US dollars everywhere else. The currency is fixed once you've paid your first invoice.

If the payment doesn't go through, nothing is charged. Click **Try again**, **Use another card**, or, on the yearly term, **Switch to monthly**. If the page says your organization still owes an earlier payment, pay the open invoices from **Billing details** first.

## Read your billing statement

Once you subscribe, the Billing page shows your statement:

- **This period:** an estimate of your next invoice, your plan, and your usage so far.
- **Usage:** task runs and compute minutes this period, against what your plan includes. Switch to an earlier period with the list at the top right. See how [task runs](../03.task-runs/index.md) and [Cloud compute](../02.cloud-compute/index.md) are counted.
- **Cost by instance:** what each instance costs this period.
- **Recent invoices:** your last 3 invoices, with their status and a PDF. **View all** opens your full history in the Stripe billing portal (Billing: Write).

The invoice estimate can trail your live usage by up to an hour.

**Billing details**, at the top of the page, opens the Stripe billing portal in a new tab. Update your card, billing address and tax ID there, or pay an open invoice.

## How usage is billed

Your plan includes a monthly amount of task runs and compute minutes for your whole organization. Only usage above it is charged, every month, on the invoice that closes the month. Compute is billed per runner size (S, M, L, XL).

Usage is counted from the moment your subscription starts. Trial usage is never billed.

## Set a usage budget

A monthly usage budget emails the members with Billing access when your usage reaches 50%, 75% and 100% of the budget.

1. On the Billing page, find **Monthly usage budget** and click **Set budget**.
2. Enter an amount and click **Save budget**.

The budget covers task runs and compute minutes, not your plan's fixed fees. You can change or remove it at any time.

:::alert{type="info"}
A budget only sends emails. It never stops or caps your usage, and your flows keep running past 100%.
:::

## Change your plan

1. On the Billing page, click **Manage plan**.
2. Change the **Tenants** or **Concurrency slots** of an instance.
3. Click **Review change**, check the amount, then click **Apply change**.

The change applies right away, and nothing is charged that day:

- **More capacity:** the difference for the rest of the period is added to your next invoice.
- **Less capacity:** you get a credit for the rest of the period, used on your next invoices. It is not paid back to your card.

You can't change your plan while a payment is due, or while a cancellation is scheduled (click **Keep plan** first). To change your plan while one of your instances is stopped, to switch between monthly and yearly, or to add an instance, contact [Kestra support](mailto:support@kestra.io).

## Cancel your subscription

1. On the Billing page, click **Manage plan**.
2. At the bottom, click **Cancel subscription**.
3. Check the dates in the dialog, then click **Cancel subscription** again.

Your plan stays active until the end of the period you paid for, and nothing is refunded. A banner shows the end date on every Console page. To undo the cancellation before then, click **Keep my plan** in the banner.

- **Monthly:** the last invoice covers usage up to the end date, with no plan fee.
- **Yearly:** usage is still invoiced every month until the end date.

After the end date, your instances stop after midnight UTC, and your data is deleted 30 days later. See [when your instance stops](#when-your-instance-stops).

## When a payment fails

If your card is saved on your account, renewals and monthly usage invoices are charged to it automatically. When a charge fails:

1. Stripe emails the billing contact and retries the card.
2. **Your instances keep running.** You have 14 days to pay. A banner on every Console page shows the last day.
3. Click **Pay now** in the banner to pay the open invoice in the Stripe billing portal (Billing: Write). You can also update your card there.
4. You can't change your plan until the invoice is paid.

If you don't pay by the date in the banner, your instances stop the next day and your data is deleted 30 days later. Pay before then and everything continues as before. If Stripe stops retrying, the subscription ends: to come back, pay the open invoices from **Billing details**, then subscribe again.

## When your instance stops

| | Trial ended | Payment not made | Subscription cancelled |
| --- | --- | --- | --- |
| **Instance stops** | On the first day after your trial ends | 14 days after the payment was due | At the end of the paid period |
| **Data deleted** | 30 days after the instance stops | 30 days after the instance stops | 30 days after the instance stops |
| **To keep it** | Start a subscription | Pay the open invoices. If the subscription has ended, then start a new one | Click **Keep my plan** before the end date, or start a new subscription |

Every member of your Console organization gets an email with the deletion date, and another 7 days before it. Until the deletion date, you can open Console and subscribe again (after a failed payment, pay the open invoices first): your instances start once the first payment goes through. After the deletion, the Billing page only shows your invoices.

:::alert{type="warning"}
Deleted data cannot be restored. Export your flows and other data from your instance before the deletion date.
:::

## Who gets which email

| Email | Sent to |
| --- | --- |
| Invoices and failed payments | The billing email on your Stripe account |
| Yearly renewal reminder, about 60 days before (not sent if a cancellation is scheduled) | The billing email on your Stripe account |
| Usage budget reached 50%, 75% or 100% | Console members who can see billing |
| Subscription ended, with the deletion date | Every member of your Console organization |
| Data deleted in 7 days | Every member of your Console organization |

## FAQ

**Is my trial usage billed?**
No. The Billing page shows what it would cost at paid rates.

**My card was declined on a yearly plan. What can I do?**
Business cards often have a limit on a single payment, and a yearly plan can exceed it. Ask your bank to raise the limit, use another card, or switch to monthly.

**I'm on the yearly term. Why do I get a monthly invoice?**
The yearly payment covers the plan fee. Usage is invoiced every month.

**Why does the invoice estimate differ from my usage?**
The estimate can trail your live usage by up to an hour.

**Can I see Billing in my Kestra instance?**
No. Billing is only in Console.
