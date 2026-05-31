-- CreateTable
CREATE TABLE `deleted_users_audit` (
    `id` VARCHAR(191) NOT NULL,
    `original_user_id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `deleted_at` DATETIME(3) NOT NULL,
    `reregistered_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
