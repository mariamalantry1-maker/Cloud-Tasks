const SUPABASE_URL ="https://wpyyrneqdzwwmhheoiwd.supabase.co ";
const SUPABASE_KEY = " sb_publishable_xMNOt_Bpjf-5llVlMMSdJw_a5ZSsb0g";
const supabaseClient = supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
console.log("تم الربط:",supabaseClient);

/* ======================================
   CLOUD TASKS - SUPABASE CONNECTION
====================================== */

// 1. بيانات اتصال Supabase
const SUPABASE_URL = "ضع رابط مشروعك هنا";
const SUPABASE_ANON_KEY = "ضع publishable key هنا";

// إنشاء الاتصال
const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

// اسم الجدول
const TABLE = "tasks";

// عناصر HTML
const taskForm = document.getElementById("taskForm");
const taskTitle = document.getElementById("taskTitle");
const taskDescription = document.getElementById("taskDescription");
const tasksList = document.getElementById("tasksList");
const searchInput = document.getElementById("searchInput");
const filterTasks = document.getElementById("filterTasks");

// الإحصائيات
const totalTasks = document.getElementById("totalTasks");
const completedTasks = document.getElementById("completedTasks");
const remainingTasks = document.getElementById("remainingTasks");

// تخزين المهام محلياً للعرض والتصفية
let tasks = [];


/* ======================================
   2. جلب المهام من Supabase
====================================== */

async function loadTasks() {
    tasksList.textContent = "جاري تحميل المهام...";

    const { data, error } = await db
        .from(TABLE)
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Load error:", error);
        tasksList.textContent = "تعذر تحميل المهام. تحقق من الاتصال.";
        return;
    }

    tasks = data || [];

    renderTasks();
    updateStats();
}


/* ======================================
   3. إضافة مهمة جديدة
====================================== */

taskForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = taskTitle.value.trim();
    const description = taskDescription.value.trim();

    if (!name) {
        alert("يرجى كتابة اسم المهمة");
        return;
    }

    const button = taskForm.querySelector(".add-button");
    button.disabled = true;
    button.textContent = "جاري الحفظ...";

    const { error } = await db
        .from(TABLE)
        .insert([
            {
                task_name: name,
                task_description: description || null,
                is_completed: false
            }
        ]);

    button.disabled = false;
    button.textContent = "+ إضافة المهمة";

    if (error) {
        console.error("Insert error:", error);
        alert("حدث خطأ أثناء إضافة المهمة");
        return;
    }

    taskForm.reset();

    await loadTasks();

    alert("تمت إضافة المهمة بنجاح!");
});


/* ======================================
   4. عرض المهام
====================================== */

function renderTasks() {

    const search = searchInput.value.trim().toLowerCase();
    const filter = filterTasks.value;

    const filteredTasks = tasks.filter(task => {

        const matchesSearch =
            (task.task_name || "").toLowerCase().includes(search) ||
            (task.task_description || "").toLowerCase().includes(search);

        const matchesFilter =
            filter === "all" ||
            (filter === "completed" && task.is_completed) ||
            (filter === "pending" && !task.is_completed);

        return matchesSearch && matchesFilter;
    });

    tasksList.replaceChildren();

    if (filteredTasks.length === 0) {

        const empty = document.createElement("div");
        empty.className = "empty-state";

        const icon = document.createElement("div");
        icon.textContent = "📭";

        const heading = document.createElement("h3");
        heading.textContent = "لا توجد مهام";

        const message = document.createElement("p");
        message.textContent = "أضف مهمة جديدة أو غيّر خيارات البحث.";

        empty.append(icon, heading, message);
        tasksList.appendChild(empty);

        return;
    }

    filteredTasks.forEach(task => {

        const card = document.createElement("div");
        card.className = "task-card";

        if (task.is_completed) {
            card.classList.add("completed");
        }

        const content = document.createElement("div");
        content.className = "task-content";

        const title = document.createElement("h3");
        title.textContent = task.task_name;

        const description = document.createElement("p");
        description.textContent =
            task.task_description || "لا يوجد وصف للمهمة";

        const status = document.createElement("span");
        status.className = "task-status";
        status.textContent = task.is_completed
            ? "✅ مكتملة"
            : "⏳ قيد التنفيذ";

        content.append(title, description, status);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        // زر إكمال المهمة
        const completeButton = document.createElement("button");
        completeButton.type = "button";
        completeButton.textContent = task.is_completed
            ? "إلغاء الإكمال"
            : "إكمال المهمة";

        completeButton.addEventListener("click", () => {
            toggleTask(task.id, task.is_completed);
        });

        // زر الحذف
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "🗑️ حذف";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", () => {
            deleteTask(task.id);
        });

        actions.append(completeButton, deleteButton);
        card.append(content, actions);

        tasksList.appendChild(card);
    });
}


/* ======================================
   5. تغيير حالة المهمة
====================================== */

async function toggleTask(id, currentStatus) {

    const { error } = await db
        .from(TABLE)
        .update({
            is_completed: !currentStatus
        })
        .eq("id", id);

    if (error) {
        console.error("Update error:", error);
        alert("تعذر تحديث حالة المهمة");
        return;
    }

    await loadTasks();
}


/* ======================================
   6. حذف المهمة
====================================== */

async function deleteTask(id) {

    const confirmed = confirm(
        "هل أنت متأكد من حذف هذه المهمة؟"
    );

    if (!confirmed) return;

    const { error } = await db
        .from(TABLE)
        .delete()
        .eq("id", id);

    if (error) {
        console.error("Delete error:", error);
        alert("تعذر حذف المهمة");
        return;
    }

    await loadTasks();

    alert("تم حذف المهمة بنجاح");
}


/* ======================================
   7. البحث والتصفية
====================================== */

searchInput.addEventListener("input", renderTasks);

filterTasks.addEventListener("change", renderTasks);


/* ======================================
   8. تحديث الإحصائيات
====================================== */

function updateStats() {

    const total = tasks.length;

    const completed = tasks.filter(
        task => task.is_completed
    ).length;

    const remaining = total - completed;

    totalTasks.textContent = total;
    completedTasks.textContent = completed;
    remainingTasks.textContent = remaining;
}


/* ======================================
   9. تشغيل التطبيق
====================================== */

loadTasks();س
