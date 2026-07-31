import json
import sqlite3
import os
from typing import Dict, Any, List, Optional
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings

class DualDatabase:
    def __init__(self):
        self.use_mongodb = False
        self.mongo_client = None
        self.mongo_db = None
        
        # Try to configure MongoDB if URI is provided
        if settings.MONGODB_URI:
            try:
                self.mongo_client = AsyncIOMotorClient(settings.MONGODB_URI)
                # Parse database name from URI or use default
                db_name = settings.MONGODB_URI.split("/")[-1].split("?")[0]
                if not db_name:
                    db_name = "cybershield"
                self.mongo_db = self.mongo_client[db_name]
                self.use_mongodb = True
                print(f"Connected successfully to MongoDB: {db_name}")
            except Exception as e:
                print(f"Failed to connect to MongoDB: {e}. Falling back to SQLite...")
                self.use_mongodb = False

        if not self.use_mongodb:
            self.sqlite_db_path = settings.SQLITE_DB_FILE
            self._init_sqlite()
            print(f"Using SQLite database at: {self.sqlite_db_path}")

    def _init_sqlite(self):
        conn = sqlite3.connect(self.sqlite_db_path)
        cursor = conn.cursor()
        # We store each collection in a separate table with schema: id TEXT PRIMARY KEY, doc TEXT (JSON string)
        collections = ["users", "scans", "reports", "chat_history", "threat_history"]
        for col in collections:
            cursor.execute(f"""
                CREATE TABLE IF NOT EXISTS {col} (
                    id TEXT PRIMARY KEY,
                    doc TEXT
                )
            """)
        conn.commit()
        conn.close()

    def _get_sqlite_connection(self):
        conn = sqlite3.connect(self.sqlite_db_path)
        conn.row_factory = sqlite3.Row
        return conn

    # Helper to evaluate if document matches basic Mongo query dictionary
    def _matches_query(self, doc: Dict[str, Any], query: Dict[str, Any]) -> bool:
        for k, v in query.items():
            if k not in doc:
                return False
            # Handle equality or check in list
            if isinstance(v, dict):
                # Basic support for special operators like $eq, $in
                if "$in" in v:
                    if doc[k] not in v["$in"]:
                        return False
                elif "$eq" in v:
                    if doc[k] != v["$eq"]:
                        return False
            elif doc[k] != v:
                return False
        return True

    # MongoDB-like abstraction layer
    async def insert_one(self, collection: str, document: Dict[str, Any]) -> Dict[str, Any]:
        if "id" not in document and "_id" not in document:
            import uuid
            document["id"] = str(uuid.uuid4())
        elif "_id" in document and "id" not in document:
            document["id"] = str(document["_id"])
            
        if self.use_mongodb:
            # MongoDB uses _id. If user provided id, we map it
            doc_to_insert = document.copy()
            if "id" in doc_to_insert:
                doc_to_insert["_id"] = doc_to_insert["id"]
            await self.mongo_db[collection].insert_one(doc_to_insert)
            return document
        else:
            conn = self._get_sqlite_connection()
            cursor = conn.cursor()
            doc_id = document.get("id")
            cursor.execute(
                f"INSERT OR REPLACE INTO {collection} (id, doc) VALUES (?, ?)",
                (doc_id, json.dumps(document))
            )
            conn.commit()
            conn.close()
            return document

    async def find_one(self, collection: str, query: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if self.use_mongodb:
            # Map queries on 'id' to '_id'
            q = query.copy()
            if "id" in q:
                q["_id"] = q.pop("id")
            result = await self.mongo_db[collection].find_one(q)
            if result:
                result["id"] = result["_id"]
                return result
            return None
        else:
            conn = self._get_sqlite_connection()
            cursor = conn.cursor()
            # If query is by ID, perform direct index lookup (very fast)
            if "id" in query and isinstance(query["id"], str):
                cursor.execute(f"SELECT doc FROM {collection} WHERE id = ?", (query["id"],))
                row = cursor.fetchone()
                conn.close()
                if row:
                    return json.loads(row[0])
                return None
            
            # General scan query matching
            cursor.execute(f"SELECT doc FROM {collection}")
            rows = cursor.fetchall()
            conn.close()
            for row in rows:
                doc = json.loads(row["doc"])
                if self._matches_query(doc, query):
                    return doc
            return None

    async def find_many(
        self, 
        collection: str, 
        query: Dict[str, Any] = None, 
        limit: int = 100,
        sort_key: str = None,
        sort_descing: bool = True
    ) -> List[Dict[str, Any]]:
        query = query or {}
        if self.use_mongodb:
            # Map query ID
            q = query.copy()
            if "id" in q:
                q["_id"] = q.pop("id")
            cursor = self.mongo_db[collection].find(q)
            if sort_key:
                direction = -1 if sort_descing else 1
                # If key is id, sort by _id
                s_key = "_id" if sort_key == "id" else sort_key
                cursor = cursor.sort(s_key, direction)
            
            results = []
            async for doc in cursor.to_list(length=limit):
                doc["id"] = doc["_id"]
                results.append(doc)
            return results
        else:
            conn = self._get_sqlite_connection()
            cursor = conn.cursor()
            cursor.execute(f"SELECT doc FROM {collection}")
            rows = cursor.fetchall()
            conn.close()
            
            results = []
            for row in rows:
                doc = json.loads(row["doc"])
                if self._matches_query(doc, query):
                    results.append(doc)
            
            # Handle sorting in Python
            if sort_key:
                results.sort(key=lambda x: x.get(sort_key), reverse=sort_descing)
                
            return results[:limit]

    async def update_one(self, collection: str, query: Dict[str, Any], update_data: Dict[str, Any]) -> bool:
        if self.use_mongodb:
            q = query.copy()
            if "id" in q:
                q["_id"] = q.pop("id")
            # If update data contains $set, use it directly, else wrap it
            upd = update_data if any(k.startswith('$') for k in update_data.keys()) else {"$set": update_data}
            res = await self.mongo_db[collection].update_one(q, upd)
            return res.modified_count > 0
        else:
            doc = await self.find_one(collection, query)
            if not doc:
                return False
            
            # Apply updates
            if "$set" in update_data:
                doc.update(update_data["$set"])
            else:
                doc.update(update_data)
                
            conn = self._get_sqlite_connection()
            cursor = conn.cursor()
            cursor.execute(
                f"UPDATE {collection} SET doc = ? WHERE id = ?",
                (json.dumps(doc), doc.get("id"))
            )
            conn.commit()
            conn.close()
            return True

    async def delete_one(self, collection: str, query: Dict[str, Any]) -> bool:
        if self.use_mongodb:
            q = query.copy()
            if "id" in q:
                q["_id"] = q.pop("id")
            res = await self.mongo_db[collection].delete_one(q)
            return res.deleted_count > 0
        else:
            doc = await self.find_one(collection, query)
            if not doc:
                return False
            
            conn = self._get_sqlite_connection()
            cursor = conn.cursor()
            cursor.execute(f"DELETE FROM {collection} WHERE id = ?", (doc.get("id"),))
            conn.commit()
            conn.close()
            return True

db = DualDatabase()
