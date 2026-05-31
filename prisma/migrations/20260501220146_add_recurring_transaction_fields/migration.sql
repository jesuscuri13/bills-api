/*
  Warnings:

  - Added the required column `account_id` to the `recurring_transactions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `created_by_id` to the `recurring_transactions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `type` to the `recurring_transactions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `recurring_transactions` ADD COLUMN `account_id` VARCHAR(191) NOT NULL,
    ADD COLUMN `category_id` VARCHAR(191) NULL,
    ADD COLUMN `contact_id` VARCHAR(191) NULL,
    ADD COLUMN `created_by_id` VARCHAR(191) NOT NULL,
    ADD COLUMN `to_account_id` VARCHAR(191) NULL,
    ADD COLUMN `type` ENUM('EXPENSE', 'INCOME', 'TRANSFER', 'LOAN_GIVEN', 'LOAN_RECEIVED', 'LOAN_REPAYMENT', 'DEBT_REPAYMENT') NOT NULL;

-- AddForeignKey
ALTER TABLE `workspace_members` ADD CONSTRAINT `workspace_members_workspace_id_fkey` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `workspace_invitations` ADD CONSTRAINT `workspace_invitations_workspace_id_fkey` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recurring_transactions` ADD CONSTRAINT `recurring_transactions_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recurring_transactions` ADD CONSTRAINT `recurring_transactions_to_account_id_fkey` FOREIGN KEY (`to_account_id`) REFERENCES `accounts`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recurring_transactions` ADD CONSTRAINT `recurring_transactions_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recurring_transactions` ADD CONSTRAINT `recurring_transactions_contact_id_fkey` FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recurring_transactions` ADD CONSTRAINT `recurring_transactions_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
