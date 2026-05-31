-- AlterTable
ALTER TABLE `audit_logs` MODIFY `action` ENUM('LOGIN', 'LOGOUT', 'LOGIN_FAILED', 'PASSWORD_CHANGED', 'TOKEN_REFRESHED', 'OTP_SENT', 'OTP_VERIFIED', 'TOTP_ENABLED', 'TOTP_DISABLED', 'PASSKEY_REGISTERED', 'PASSKEY_REMOVED', 'USER_CREATED', 'USER_UPDATED', 'USER_DELETED', 'SUBSCRIPTION_CREATED', 'SUBSCRIPTION_UPGRADED', 'SUBSCRIPTION_DOWNGRADED', 'SUBSCRIPTION_CANCELLED', 'SUBSCRIPTION_EXPIRED', 'WORKSPACE_CREATED', 'WORKSPACE_UPDATED', 'WORKSPACE_DELETED', 'MEMBER_INVITED', 'MEMBER_JOINED', 'MEMBER_REMOVED', 'MEMBER_ROLE_CHANGED', 'ACCOUNT_CREATED', 'ACCOUNT_UPDATED', 'ACCOUNT_DELETED', 'TRANSACTION_CREATED', 'TRANSACTION_UPDATED', 'TRANSACTION_GHOST_EDITED', 'TRANSACTION_DELETED', 'CATEGORY_CREATED', 'CATEGORY_UPDATED', 'CATEGORY_DELETED', 'CONTACT_CREATED', 'CONTACT_UPDATED', 'CONTACT_DELETED', 'MILESTONE_CREATED', 'MILESTONE_UPDATED', 'MILESTONE_DELETED', 'EXCHANGE_RATE_SET', 'DATA_EXPORTED') NOT NULL;

-- AlterTable
ALTER TABLE `transactions` ADD COLUMN `is_hidden` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `reversal_of_id` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `users` ADD COLUMN `is_totp_enabled` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `otp_expires_at` DATETIME(3) NULL,
    ADD COLUMN `otp_hash` VARCHAR(256) NULL,
    ADD COLUMN `totp_secret` VARCHAR(256) NULL;

-- AlterTable
ALTER TABLE `workspaces` ADD COLUMN `weekend_multiplier` DECIMAL(3, 2) NOT NULL DEFAULT 1.0;

-- CreateTable
CREATE TABLE `milestones` (
    `id` VARCHAR(191) NOT NULL,
    `workspace_id` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NOT NULL,
    `amountCents` DECIMAL(15, 2) NOT NULL,
    `target_date` DATE NOT NULL,
    `account_id` VARCHAR(191) NULL,
    `category_id` VARCHAR(191) NULL,
    `created_by_id` VARCHAR(191) NOT NULL,
    `is_paid` BOOLEAN NOT NULL DEFAULT false,
    `paid_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    INDEX `milestones_workspace_id_target_date_idx`(`workspace_id`, `target_date`),
    INDEX `milestones_workspace_id_is_paid_idx`(`workspace_id`, `is_paid`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `exchange_rates` (
    `id` VARCHAR(191) NOT NULL,
    `from_currency` VARCHAR(3) NOT NULL,
    `to_currency` VARCHAR(3) NOT NULL,
    `rate` DECIMAL(18, 8) NOT NULL,
    `date` DATE NOT NULL,
    `source` VARCHAR(50) NOT NULL DEFAULT 'MANUAL',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `exchange_rates_from_currency_to_currency_date_idx`(`from_currency`, `to_currency`, `date`),
    UNIQUE INDEX `exchange_rates_from_currency_to_currency_date_key`(`from_currency`, `to_currency`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `passkey_credentials` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `credential_id` VARCHAR(1024) NOT NULL,
    `public_key` LONGBLOB NOT NULL,
    `counter` BIGINT NOT NULL DEFAULT 0,
    `device_type` VARCHAR(32) NOT NULL,
    `backed_up` BOOLEAN NOT NULL DEFAULT false,
    `transports` VARCHAR(256) NULL,
    `name` VARCHAR(100) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `last_used_at` DATETIME(3) NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `passkey_credentials_credential_id_key`(`credential_id`),
    INDEX `passkey_credentials_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `webauthn_challenges` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NULL,
    `challenge` VARCHAR(512) NOT NULL,
    `type` VARCHAR(20) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `webauthn_challenges_challenge_key`(`challenge`),
    INDEX `webauthn_challenges_challenge_idx`(`challenge`),
    INDEX `webauthn_challenges_expires_at_idx`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `transactions_workspace_id_is_hidden_idx` ON `transactions`(`workspace_id`, `is_hidden`);

-- AddForeignKey
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_reversal_of_id_fkey` FOREIGN KEY (`reversal_of_id`) REFERENCES `transactions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `milestones` ADD CONSTRAINT `milestones_workspace_id_fkey` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `milestones` ADD CONSTRAINT `milestones_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `milestones` ADD CONSTRAINT `milestones_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `milestones` ADD CONSTRAINT `milestones_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `passkey_credentials` ADD CONSTRAINT `passkey_credentials_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
