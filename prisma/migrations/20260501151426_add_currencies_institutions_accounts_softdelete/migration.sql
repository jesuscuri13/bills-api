/*
  Warnings:

  - You are about to alter the column `balance` on the `account_balances` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to alter the column `transfer_amount` on the `account_entries` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to alter the column `loan_amount` on the `account_entries` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to alter the column `income_amount` on the `account_entries` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to alter the column `expense_amount` on the `account_entries` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to alter the column `running_balance` on the `account_entries` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to drop the column `bank_name` on the `accounts` table. All the data in the column will be lost.
  - You are about to drop the column `currency` on the `accounts` table. All the data in the column will be lost.
  - The values [BANK] on the enum `accounts_type` will be removed. If these variants are still used in the database, this will fail.
  - You are about to alter the column `initial_balance` on the `accounts` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to alter the column `current_balance` on the `accounts` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to alter the column `current_balance` on the `contacts` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to alter the column `total_balance` on the `daily_snapshots` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to alter the column `daily_diff` on the `daily_snapshots` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to alter the column `estimated_total` on the `daily_snapshots` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to alter the column `amount` on the `loan_records` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to alter the column `running_balance` on the `loan_records` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to alter the column `amount` on the `recurring_transactions` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Decimal(15,2)`.
  - You are about to drop the column `currency` on the `workspaces` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE `workspace_invitations` DROP FOREIGN KEY `workspace_invitations_workspace_id_fkey`;

-- DropForeignKey
ALTER TABLE `workspace_members` DROP FOREIGN KEY `workspace_members_workspace_id_fkey`;

-- DropIndex
DROP INDEX `workspace_invitations_workspace_id_email_status_key` ON `workspace_invitations`;

-- DropIndex
DROP INDEX `workspace_members_workspace_id_user_id_key` ON `workspace_members`;

-- AlterTable
ALTER TABLE `account_balances` ADD COLUMN `deleted_at` DATETIME(3) NULL,
    MODIFY `balance` DECIMAL(15, 2) NOT NULL;

-- AlterTable
ALTER TABLE `account_entries` ADD COLUMN `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `deleted_at` DATETIME(3) NULL,
    MODIFY `transfer_amount` DECIMAL(15, 2) NULL,
    MODIFY `loan_amount` DECIMAL(15, 2) NULL,
    MODIFY `income_amount` DECIMAL(15, 2) NULL,
    MODIFY `expense_amount` DECIMAL(15, 2) NULL,
    MODIFY `running_balance` DECIMAL(15, 2) NOT NULL;

-- AlterTable
ALTER TABLE `accounts` DROP COLUMN `bank_name`,
    DROP COLUMN `currency`,
    ADD COLUMN `credit_limit` DECIMAL(15, 2) NULL,
    ADD COLUMN `currency_code` VARCHAR(3) NOT NULL DEFAULT 'PEN',
    ADD COLUMN `institution_id` VARCHAR(191) NULL,
    MODIFY `type` ENUM('CASH', 'BANK_CHECKING', 'BANK_SAVINGS', 'CREDIT_CARD', 'DIGITAL_WALLET', 'INVESTMENT', 'OTHER') NOT NULL,
    MODIFY `account_number` VARCHAR(20) NULL,
    MODIFY `initial_balance` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    MODIFY `current_balance` DECIMAL(15, 2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `category_groups` ADD COLUMN `deleted_at` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `contacts` MODIFY `current_balance` DECIMAL(15, 2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `daily_snapshots` ADD COLUMN `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `deleted_at` DATETIME(3) NULL,
    MODIFY `total_balance` DECIMAL(15, 2) NOT NULL,
    MODIFY `daily_diff` DECIMAL(15, 2) NOT NULL,
    MODIFY `estimated_total` DECIMAL(15, 2) NULL;

-- AlterTable
ALTER TABLE `loan_records` ADD COLUMN `deleted_at` DATETIME(3) NULL,
    MODIFY `amount` DECIMAL(15, 2) NOT NULL,
    MODIFY `running_balance` DECIMAL(15, 2) NOT NULL;

-- AlterTable
ALTER TABLE `recurring_transactions` ADD COLUMN `deleted_at` DATETIME(3) NULL,
    MODIFY `amount` DECIMAL(15, 2) NOT NULL;

-- AlterTable
ALTER TABLE `workspace_invitations` ADD COLUMN `deleted_at` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `workspace_members` ADD COLUMN `deleted_at` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `workspaces` DROP COLUMN `currency`,
    ADD COLUMN `default_currency` VARCHAR(3) NOT NULL DEFAULT 'PEN';

-- CreateTable
CREATE TABLE `currencies` (
    `code` VARCHAR(3) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `symbol` VARCHAR(5) NOT NULL,
    `decimal_places` INTEGER NOT NULL DEFAULT 2,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `deleted_at` DATETIME(3) NULL,

    PRIMARY KEY (`code`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `financial_institutions` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `type` ENUM('BANK', 'DIGITAL_WALLET', 'OTHER') NOT NULL,
    `country_code` VARCHAR(2) NOT NULL,
    `logo_url` VARCHAR(512) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `financial_institutions_name_country_code_key`(`name`, `country_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `workspace_invitations_workspace_id_email_status_idx` ON `workspace_invitations`(`workspace_id`, `email`, `status`);

-- CreateIndex
CREATE INDEX `workspace_members_workspace_id_user_id_idx` ON `workspace_members`(`workspace_id`, `user_id`);

-- AddForeignKey
ALTER TABLE `workspaces` ADD CONSTRAINT `workspaces_default_currency_fkey` FOREIGN KEY (`default_currency`) REFERENCES `currencies`(`code`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `accounts` ADD CONSTRAINT `accounts_currency_code_fkey` FOREIGN KEY (`currency_code`) REFERENCES `currencies`(`code`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `accounts` ADD CONSTRAINT `accounts_institution_id_fkey` FOREIGN KEY (`institution_id`) REFERENCES `financial_institutions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Note: account_entries_account_id_fkey and loan_records_transaction_id_fkey
-- already exist from the initial migration — no need to re-add them.
